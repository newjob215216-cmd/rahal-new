CREATE TABLE IF NOT EXISTS "golden_roads" (
 "id" text PRIMARY KEY, "name_en" text NOT NULL, "name_ar" text NOT NULL, "name_tr" text NOT NULL,
 "region" text NOT NULL, "city" text NOT NULL, "governorate" text NOT NULL,
 "category" text NOT NULL, "difficulty" text NOT NULL, "road_type" text NOT NULL,
 "motorcycle_access" boolean NOT NULL DEFAULT false, "start_point" jsonb, "end_point" jsonb, "route_geometry" jsonb,
 "route_length_meters" numeric(14,2), "estimated_ride_time_seconds" integer,
 "safety_notes" text NOT NULL DEFAULT '', "legal_restrictions" text NOT NULL DEFAULT '',
 "source_urls" jsonb NOT NULL DEFAULT '[]', "source_type" text NOT NULL, "evidence_level" text NOT NULL,
 "geometry_evidence_url" text,
 "verification_status" text NOT NULL DEFAULT 'NEEDS_REVIEW', "verified_at" timestamptz,
 "verification_notes" text NOT NULL DEFAULT '', "is_published" boolean NOT NULL DEFAULT false,
 "motorcycle_access_proof_urls" jsonb NOT NULL DEFAULT '[]', "provenance" jsonb NOT NULL DEFAULT '[]',
 "created_at" timestamptz NOT NULL DEFAULT now(), "updated_at" timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT "golden_roads_publish_requirements" CHECK (
  is_published = false OR (motorcycle_access = true AND verification_status = 'PUBLISHED' AND verified_at IS NOT NULL
   AND jsonb_array_length(source_urls) > 0 AND jsonb_array_length(motorcycle_access_proof_urls) > 0
   AND jsonb_array_length(provenance) > 0 AND geometry_evidence_url IS NOT NULL AND route_geometry IS NOT NULL AND start_point IS NOT NULL AND end_point IS NOT NULL
   AND route_length_meters > 0 AND estimated_ride_time_seconds > 0)
 )
);
CREATE INDEX IF NOT EXISTS "golden_roads_region_city_idx" ON "golden_roads" ("region","city");
CREATE INDEX IF NOT EXISTS "golden_roads_published_idx" ON "golden_roads" ("is_published","region");

CREATE TABLE IF NOT EXISTS "golden_road_regions" (
 "code" text PRIMARY KEY, "name_en" text NOT NULL, "name_ar" text NOT NULL, "name_tr" text NOT NULL,
 "coverage_status" text NOT NULL DEFAULT 'NO_VERIFIED_GOLDEN_ROAD'
);
INSERT INTO golden_road_regions (code,name_en,name_ar,name_tr) VALUES
 ('01','Riyadh','الرياض','Riyad'),('02','Makkah','مكة المكرمة','Mekke'),('03','Madinah','المدينة المنورة','Medine'),
 ('04','Qassim','القصيم','Kasım'),('05','Eastern Province','المنطقة الشرقية','Doğu Bölgesi'),('06','Asir','عسير','Asir'),
 ('07','Tabuk','تبوك','Tebük'),('08','Hail','حائل','Hail'),('09','Northern Borders','الحدود الشمالية','Kuzey Sınırları'),
 ('10','Jazan','جازان','Cizan'),('11','Najran','نجران','Necran'),('12','Al Bahah','الباحة','Baha'),('13','Al Jawf','الجوف','Cevf')
 ON CONFLICT (code) DO NOTHING;
INSERT INTO golden_roads
 (id,name_en,name_ar,name_tr,region,city,governorate,category,difficulty,road_type,source_urls,source_type,evidence_level,verification_status,verification_notes)
 VALUES
 ('al-hada-research','Al Hada','الهدا','Al Hada','02','Al Hada','Taif','MOUNTAIN_PASS','UNKNOWN','PAVED',
  '["https://saudipedia.com/en/aqabat-al-kurr","https://www.spa.gov.sa/en/N2235335"]','GOVERNMENT_AND_NEWS','PARTIAL','NEEDS_REVIEW',
  'Research candidate only. Motorcycle access and verified road-following geometry are not established.')
 ON CONFLICT (id) DO NOTHING;
INSERT INTO golden_roads
 (id,name_en,name_ar,name_tr,region,city,governorate,category,difficulty,road_type,source_urls,source_type,evidence_level,verification_status,verification_notes)
 VALUES
 ('riyadh-thumamah-research','Thumamah Road','طريق الثمامة','Thumamah Yolu','01','Riyadh','Riyadh','DESERT_ROAD','UNKNOWN','PAVED',
  '["https://www.rcrc.gov.sa/en/117912-2"]','OFFICIAL_REFERENCE','PARTIAL','NEEDS_REVIEW','Development reference only; motorcycle access and geometry are unverified.'),
 ('asir-aqabat-research','Asir Mountain Passes','عقبات عسير','Asir Dağ Geçitleri','06','Abha','Asir','MOUNTAIN_PASS','UNKNOWN','PAVED',
  '["https://saudipedia.com/en/list-of-mountain-road-aqabat-in-saudi-arabia","https://saudipedia.com/en/aqabat-roads-in-saudi-arabia"]','OFFICIAL_REFERENCE','PARTIAL','NEEDS_REVIEW','Research candidate; individual road geometry and motorcycle access are unverified.')
 ON CONFLICT (id) DO NOTHING;