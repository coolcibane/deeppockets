# Welfare requests — how they are handled (FR10)

*Written 2026-09-28. For whoever looks after requests at DUT Student Services, and for the team.*

## What the student sees

Profile → **Student support** lists the three services (food garden, emergency meal voucher, peer tutoring) with their contact details. Asking for one gives the student a code such as `DP-7K3M-Q9X4`, which stays on their phone. The screen tells them to take the code to the office, and that requests are handled by hand for now.

## What the server keeps

`welfare_request` holds the service, a status, when it was made and last changed, and the **SHA-256 of the code**. It has no user id, no name, no student number and no note. Nobody using the app can read the table, and there is no join from it to anything that identifies a student. Supabase's API gateway logs which session called the submit function and when, but the table does not.

## Finding a request from the code the student shows

In the Supabase SQL editor (a project admin):

```sql
select r.status, s.name, r.created_at, r.updated_at
  from welfare_request r join welfare_service s using (service_id)
 where r.code_hash = encode(sha256(convert_to(upper(replace('dp-7k3m-q9x4', ' ', '')), 'UTF8')), 'hex');
```

## Updating the status

`SUBMITTED` → `RECEIVED` → `ACTIONED` → `CLOSED`. The student sees "Sent", "Received", "Acted on" and "Closed".

```sql
update welfare_request
   set status = 'RECEIVED', updated_at = now()
 where code_hash = encode(sha256(convert_to('DP-7K3M-Q9X4', 'UTF8')), 'hex');
```

## Not built yet

- **No automatic routing.** Nothing is emailed or sent to an office. `welfare_service.contact_info` still reads "PENDING VERIFICATION — …", and the app shows that text verbatim so a placeholder can't pass as real.
- **No staff screen.** Status changes are the SQL above.
- **Codes are lost with the phone.** A student who clears the phone or loses it loses the code, by design: nothing on the server can say whose request was whose.
