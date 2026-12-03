import { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../api';

interface AttendanceStatus {
  is_clocked_in: boolean;
  last_clock_in?: string | null;
  is_verified?: boolean;
  distance_m?: number | null;
}

interface LocationCoords {
  latitude: number;
  longitude: number;
  accuracy: number;
}

interface ClockInOutProps {
  onStatusChange?: () => void;
}

function ClockInOut({ onStatusChange }: ClockInOutProps) {
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [lastClockIn, setLastClockIn] = useState<string | null | undefined>(undefined);
  const [location, setLocation] = useState<LocationCoords | null>(null);
  const [locating, setLocating] = useState(false);

  const acquireLocation = () => {
    if (!navigator.geolocation) {
      setIsError(true);
      setStatusMessage('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocating(false);
      },
      (error) => {
        console.warn('Geolocation acquisition warning:', error.message);
        setLocation(null);
        setLocating(false);
        setIsError(true);
        setStatusMessage(
          'Could not get your location. Enable location access and tap "Retry location".'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await API.get<AttendanceStatus>('attendance/status/');
        setIsClockedIn(response.data.is_clocked_in);
        setLastClockIn(response.data.last_clock_in);
      } catch (error) {
        console.error('Error fetching attendance status:', error);
      }
    };

    fetchStatus();
    acquireLocation();
  }, []);

  const handleClockAction = async (action: 'in' | 'out') => {
    setLoading(true);
    setStatusMessage('');
    setIsError(false);

    try {
      const endpoint = action === 'in' ? 'attendance/clock-in/' : 'attendance/clock-out/';

      const payload = {
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        accuracy: location?.accuracy ?? null,
      };

      const response = await API.post(endpoint, payload);

      if (action === 'in') {
        setIsClockedIn(true);
        setLastClockIn(response.data.clock_in_time ?? new Date().toISOString());
        const verifiedNote = response.data.is_verified
          ? ` (GPS verified — ${response.data.distance_m}m from workplace)`
          : ' (recorded without geofence verification)';
        setStatusMessage(`Successfully clocked in${verifiedNote}.`);
      } else {
        setIsClockedIn(false);
        setLastClockIn(null);
        const hoursNote =
          response.data.hours_worked != null
            ? ` (${response.data.hours_worked}h logged)`
            : '';
        setStatusMessage(`Successfully clocked out${hoursNote}.`);
      }

      if (onStatusChange) {
        onStatusChange();
      }
    } catch (error: unknown) {
      console.error('Clock action execution failure:', error);
      setIsError(true);
      const message =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : 'Failed to record attendance. Make sure you are logged in and location is enabled.';
      setStatusMessage(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-mist bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-abyss">Daily GPS Attendance</h2>
          <p className="text-xs text-ocean/65">
            Verify presence at your internship workplace
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isClockedIn
              ? 'bg-ocean text-white'
              : 'border border-mist bg-mist-light text-ocean'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isClockedIn ? 'bg-terracotta' : 'bg-cyan-accent'
            }`}
          />
          {isClockedIn ? 'Clocked In' : 'Clocked Out'}
        </span>
      </div>

      {isClockedIn && lastClockIn && (
        <div className="mb-4 rounded-xl bg-mist/30 px-3.5 py-2 text-xs text-abyss">
          Active session since:{' '}
          <span className="font-semibold">
            {new Date(lastClockIn).toLocaleString()}
          </span>
        </div>
      )}

      <div className="mb-5 flex items-center justify-between rounded-xl border border-mist bg-mist-light px-3.5 py-2.5 text-xs text-abyss">
        <div className="flex items-center gap-2">
          <svg
            className="h-4 w-4 text-cyan-accent"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span>
            GPS:{' '}
            <strong className="font-semibold">
              {locating
                ? 'Acquiring...'
                : location
                ? `Locked (±${Math.round(location.accuracy)}m)`
                : 'Unavailable'}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={acquireLocation}
          disabled={locating}
          className="rounded-lg border border-mist bg-white px-2.5 py-1 text-xs font-semibold text-terracotta transition hover:bg-mist-light disabled:opacity-50"
        >
          Retry GPS
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleClockAction('in')}
          disabled={loading || locating || isClockedIn}
          className="rounded-xl bg-ocean px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-abyss disabled:cursor-not-allowed disabled:opacity-45"
        >
          {loading && !isClockedIn ? 'Clocking In...' : 'Clock In'}
        </button>
        <button
          type="button"
          onClick={() => handleClockAction('out')}
          disabled={loading || locating || !isClockedIn}
          className="rounded-xl border border-terracotta bg-terracotta px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-terracotta/90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {loading && isClockedIn ? 'Clocking Out...' : 'Clock Out'}
        </button>
      </div>

      {statusMessage && (
        <div
          className={`mt-4 rounded-xl border p-3 text-xs font-medium ${
            isError
              ? 'border-terracotta/50 bg-mist-light text-terracotta'
              : 'border-mist bg-mist-light text-abyss'
          }`}
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}

export default ClockInOut;
