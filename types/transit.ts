// Contracts for the existing API responses, not runtime input validators.
export type Money = number | string;
export type PassengerTab = 'book' | 'dashboard' | 'requests' | 'profile' | 'announcements';

export interface Passenger {
  user_id: number;
  user_name: string;
  roll_no: string;
  email: string;
  year: number;
  is_admin?: boolean;
}

export interface Schedule {
  id: number;
  day_of_week: string;
  travel_date: string;
  legacy_unresolved: boolean;
  departure_time: string;
  available_seats: number;
  waiting_count: number;
  bus_number: string;
  route_from: string;
  route_to: string;
  fare: Money;
  driver_name: string;
  stops: string[];
  // Compatibility fields already supported by the timetable UI.
  days?: string[];
  weekday?: string | string[];
  day?: string | string[];
}

export interface BookingConfirmation {
  schedule: Pick<Schedule, 'departure_time' | 'bus_number' | 'route_from' | 'route_to' | 'travel_date'>;
  booking: {
    booking_code: string;
    passenger_name: string;
    passenger_id: string;
    seat_count: number;
  };
}

export interface Booking {
  can_cancel: boolean;
  travel_date: string | null;
  booking_id: number;
  origin: string;
  destination: string;
  day_of_week: string;
  dept_time: string;
  fare: Money;
  paid: Money | null;
}

export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';
export interface TripRequest {
  request_id: number;
  req_location: string;
  total_req: number;
  status: RequestStatus;
  trip_id: number;
  requested_time: string;
}

