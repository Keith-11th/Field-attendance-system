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
    <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">Daily Attendance</h2>

      <p className="mb-1 text-gray-700">
        Status:{' '}
        <span className={isClockedIn ? 'font-semibold text-green-600' : 'font-semibold text-gray-600'}>
          {isClockedIn ? 'Clocked In' : 'Clocked Out'}
        </span>
      </p>

      {isClockedIn && lastClockIn && (
        <p className="mb-2 text-sm text-gray-500">
          Since: {new Date(lastClockIn).toLocaleString()}
        </p>
      )}

      <div className="mb-4 flex items-center gap-3 text-sm text-gray-600">
        <span>
          Location:{' '}
          {locating
            ? 'Acquiring...'
            : location
            ? `Acquired (±${Math.round(location.accuracy)}m)`
            : 'Unavailable'}
        </span>
        <button
          type="button"
          onClick={acquireLocation}
          disabled={locating}
          className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          Retry location
        </button>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => handleClockAction('in')}
          disabled={loading || locating || isClockedIn}
          className="rounded-md bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading && !isClockedIn ? 'Processing...' : 'Clock In'}
        </button>
        <button
          type="button"
          onClick={() => handleClockAction('out')}
          disabled={loading || locating || !isClockedIn}
          className="rounded-md bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading && isClockedIn ? 'Processing...' : 'Clock Out'}
        </button>
      </div>

      {statusMessage && (
        <p className={`mt-3 text-sm ${isError ? 'text-red-600' : 'text-green-700'}`}>
          {statusMessage}
        </p>
      )}
    </div>
  );
}

export default ClockInOut;
