-- Idempotent seed data for FormField Supabase / PostgreSQL mirror

INSERT INTO public.forms (id, title, description, slug, theme, status, questions)
VALUES (
    'form-fitco-lead-gen',
    'FitCo Lead Generation',
    'Match prospective fitness members with the right coaching plan.',
    'fitco-lead-gen',
    '{"backgroundColor":"#1f1629","textColor":"#ffffff","buttonColor":"#d9f959","font":"Inter"}'::jsonb,
    'published',
    '[
      {"id":"q1","type":"short_text","title":"First, what is your name?","description":"We like to know who we are chatting with.","required":true,"options":[]},
      {"id":"q2","type":"email","title":"What is your email address?","description":"We will send your personalized plan here.","required":true,"options":[]},
      {"id":"q3","type":"multiple_choice","title":"What is your primary fitness goal?","description":"","required":true,"options":["Build strength","Lose weight","Improve endurance","General wellness"]},
      {"id":"q4","type":"rating","title":"How committed are you right now?","description":"1 = Just exploring, 5 = Ready today","required":false,"options":[],"scaleMin":1,"scaleMax":5}
    ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.contacts (id, name, email, source, list_name)
VALUES
    ('contact-seed-1', 'Aarav Mehta', 'aarav@acme-e2e.io', 'Form', 'Contact Formfield Sales'),
    ('contact-seed-2', 'Maya Lin', 'maya.lin@fitco.example', 'Form', 'FitCo Lead Generation')
ON CONFLICT (email) DO NOTHING;
