import type { AdminResource, AdminSection } from '@/types/admin';

// Display/form definitions only. Database identifiers remain on the server.
export const adminSections: Record<AdminResource, AdminSection> = {
  transactionLogs: { label: 'Transaction Logs', id: 'id' },
  trips: { label: 'Schedules', id: 'trip_id', fields: {
    bus_id: { label: 'Bus ID', type: 'number', min: 1 },
    route_id: { label: 'Route ID', type: 'number', min: 1 },
    d_id: { label: 'Driver ID', type: 'number', min: 1 },
    day_of_week: { label: 'Day', type: 'select', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
    dept_time: { label: 'Departure', type: 'time' },
    available_seats: { label: 'Available seats', type: 'number', min: 1 },
  } },
  buses: { label: 'Buses', id: 'bus_id', fields: {
    bus_no: { label: 'Bus number', type: 'text', maxLength: 20 }, capacity: { label: 'Capacity', type: 'number', min: 1 },
  } },
  drivers: { label: 'Drivers', id: 'd_id', fields: {
    d_name: { label: 'Name', type: 'text', maxLength: 100 },
    license_no: { label: 'Licence number', type: 'text', maxLength: 50 },
    phone_no: { label: 'Phone number', type: 'text', maxLength: 15 },
  } },
  routes: { label: 'Routes', id: 'route_id', fields: {
    origin: { label: 'Origin', type: 'text', maxLength: 100 },
    destination: { label: 'Destination', type: 'text', maxLength: 100 },
    fare: { label: 'Fare (INR)', type: 'number', min: 0, max: 999999.99, step: '0.01' },
  } },
  bookings: { label: 'Bookings', id: 'booking_id' },
  payments: { label: 'Payments', id: 'payment_id' },
  cancellations: { label: 'Cancellations', id: 'cancellation_id' },
  requests: { label: 'Trip requests', id: 'request_id' },
  waitlist: { label: 'Waitlist', id: 'waitlist_id', fields: {
    user_id: { label: 'Passenger ID', type: 'number', min: 1 },
    trip_id: { label: 'Trip ID', type: 'number', min: 1 },
  } },
  passengers: { label: 'Passengers', id: 'user_id' },
  stops: { label: 'Stops', id: 'stop_id' },
  stopOrder: { label: 'Stop order', id: 'route_id' },
};

export function isAdminResource(value: string): value is AdminResource {
  return Object.hasOwn(adminSections, value);
}
