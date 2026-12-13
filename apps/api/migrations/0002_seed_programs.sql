-- Les trois accompagnements gratuits définis par le cahier des charges (contenu réel, non fictif).
INSERT INTO services (id, code, kind, is_free, status, sort_order, created_at, updated_at) VALUES
  ('svc_personal_development',      'personal_development',      'program', 1, 'active', 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ('svc_business_entrepreneurship', 'business_entrepreneurship', 'program', 1, 'active', 2, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  ('svc_digital_technology',        'digital_technology',        'program', 1, 'active', 3, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now'));

INSERT INTO service_translations (service_id, locale, name, description) VALUES
  ('svc_personal_development', 'fr', 'Développement personnel', 'Accompagnement pour renforcer votre confiance en vous, développer votre discipline, améliorer votre communication et apprendre à devenir un bon leader.'),
  ('svc_personal_development', 'en', 'Personal development', 'Support to build your self-confidence, strengthen your discipline, improve your communication and learn to become a good leader.'),
  ('svc_business_entrepreneurship', 'fr', 'Business et entrepreneuriat', 'Accompagnement pour découvrir les bases du business, développer des idées, apprendre à entreprendre et mieux comprendre les opportunités économiques.'),
  ('svc_business_entrepreneurship', 'en', 'Business and entrepreneurship', 'Support to discover business fundamentals, develop ideas, learn how to start a venture and better understand economic opportunities.'),
  ('svc_digital_technology', 'fr', 'Digital et technologie', 'Accompagnement pour découvrir les outils numériques, l''intelligence artificielle, le marketing digital et les possibilités offertes par Internet.'),
  ('svc_digital_technology', 'en', 'Digital and technology', 'Support to discover digital tools, artificial intelligence, digital marketing and the opportunities the Internet offers.');
