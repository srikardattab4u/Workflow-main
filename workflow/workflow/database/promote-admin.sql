-- Replace the email below with any registered user's email to promote them to Admin on all teams
UPDATE team_members
SET role = 'Admin'
WHERE user_id = (SELECT id FROM users WHERE LOWER(email) = LOWER('admin@workflow.local'));