BEGIN;
INSERT INTO categories(name) SELECT unnest(ARRAY['Venues','Catering','Decoration','Photography','Religious services','Entertainment']) ON CONFLICT(name) DO NOTHING;
INSERT INTO users(email,password_hash,name,role) VALUES('eventza-sample-vendor@example.invalid','!sample-disabled','Fictional sample vendor','vendor') ON CONFLICT(email) DO NOTHING;
INSERT INTO vendor_profiles(user_id,business_name,description,city,verification_status)
SELECT id,'Eventza Sample Partners','Fictional data for demonstration only. No real vendor will receive requests.','New Delhi','pending' FROM users WHERE email='eventza-sample-vendor@example.invalid' AND password_hash='!sample-disabled' AND role='vendor' ON CONFLICT(user_id) DO NOTHING;
INSERT INTO listings(vendor_id,category_id,name,description,city,price,price_unit,capacity,inclusions,exclusions,status,sample)
SELECT p.id,c.id,s.name,s.description,s.city,s.price,s.unit,s.capacity,s.inclusions,s.exclusions,'approved',true
FROM (VALUES
 ('Venues','Sample Royal Palace Hall','Fictional banquet hall for illustration.','New Delhi',45000,'event',500,ARRAY['Hall','Seating'],ARRAY['Taxes','Custom décor']),
 ('Venues','Sample Garden Courtyard','Fictional garden venue for illustration.','Jaipur',62000,'event',700,ARRAY['Courtyard','Seating'],ARRAY['Taxes','Catering']),
 ('Catering','Sample Saffron Table','Fictional vegetarian catering service.','New Delhi',650,'plate',500,ARRAY['Vegetarian menu','Service staff'],ARRAY['Taxes','Venue']),
 ('Decoration','Sample Marigold Décor','Fictional floral and event design service.','New Delhi',18000,'event',500,ARRAY['Floral styling','Setup'],ARRAY['Taxes','Venue']),
 ('Photography','Sample Golden Hour Stories','Fictional photography service.','New Delhi',25000,'day',700,ARRAY['Photographer','Edited gallery'],ARRAY['Taxes','Travel']),
 ('Religious services','Sample Pandit Ji','Fictional puja and ceremony service in Hindi and Sanskrit.','New Delhi',5100,'ceremony',200,ARRAY['Ceremony guidance'],ARRAY['Taxes','Materials'])
) AS s(category,name,description,city,price,unit,capacity,inclusions,exclusions)
JOIN categories c ON c.name=s.category JOIN vendor_profiles p ON p.business_name='Eventza Sample Partners'
JOIN users u ON u.id=p.user_id AND u.email='eventza-sample-vendor@example.invalid' AND u.password_hash='!sample-disabled'
WHERE NOT EXISTS(SELECT 1 FROM listings l WHERE l.vendor_id=p.id AND l.name=s.name AND l.sample=true);
COMMIT;
