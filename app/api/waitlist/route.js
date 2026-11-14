import pool from '../../../lib/db';
import { getUserId, unauthorized } from '../../../lib/session';
import { validateTripDate } from '../../../lib/travel-date';

export async function GET() {
  const userId=await getUserId(); if(!userId) return unauthorized();
  try { const {rows}=await pool.query(`SELECT w.waitlist_id,w.queue_no,to_char(w.travel_date,'YYYY-MM-DD') AS travel_date,
    t.day_of_week,t.dept_time,r.origin,r.destination FROM public.waitlist w
    JOIN public.trip_schedule t USING(trip_id) JOIN public.route r USING(route_id)
    WHERE w.user_id=$1 AND w.activated_booking_id IS NULL ORDER BY w.created_at,w.waitlist_id`,[userId]); return Response.json(rows);
  } catch(error) {console.error('Waitlist lookup',error); return Response.json({error:'Could not load waitlist.'},{status:500});}
}
export async function POST(request) {
  const userId=await getUserId(); if(!userId) return unauthorized();
  const {schedule_id,travel_date}=await request.json().catch(()=>({})) || {};
  if(!Number.isSafeInteger(schedule_id)||schedule_id<1) return Response.json({error:'Choose a valid trip.'},{status:400});
  let client;
  try { client=await pool.connect(); await client.query('BEGIN');
    const {rows:[trip]}=await client.query(`SELECT b.capacity FROM public.trip_schedule t JOIN public.bus b USING(bus_id)
      WHERE t.trip_id=$1 FOR UPDATE OF t`,[schedule_id]);
    if(!trip || !(await validateTripDate(client,schedule_id,travel_date))) {await client.query('ROLLBACK'); return Response.json({error:'Trip unavailable on selected date.'},{status:400});}
    const {rows:[count]}=await client.query('SELECT COUNT(*)::int AS booked FROM transit.bookings WHERE trip_id=$1 AND travel_date=$2',[schedule_id,travel_date]);
    if(Number(count.booked)<Number(trip.capacity)) {await client.query('ROLLBACK'); return Response.json({error:'Seats are available. Book a seat instead.'},{status:409});}
    await client.query('LOCK TABLE public.waitlist IN SHARE ROW EXCLUSIVE MODE');
    const {rows:[entry]}=await client.query(`INSERT INTO public.waitlist(waitlist_id,queue_no,user_id,trip_id,travel_date)
      SELECT (SELECT COALESCE(MAX(waitlist_id),0)+1 FROM public.waitlist),
      (SELECT COALESCE(MAX(queue_no),0)+1 FROM public.waitlist WHERE trip_id=$1 AND travel_date=$3),$2,$1,$3::date
      RETURNING waitlist_id,queue_no`,[schedule_id,userId,travel_date]);
    await client.query('COMMIT'); return Response.json(entry,{status:201});
  } catch(error) {if(client) await client.query('ROLLBACK').catch(()=>{}); console.error('Waitlist join',error); return Response.json({error:error.code==='23505'?'You are already on this waitlist for this date.':'Could not join waitlist.'},{status:error.code==='23505'?409:500});}
  finally {client?.release();}
}
