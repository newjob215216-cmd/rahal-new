UPDATE golden_roads
SET name_en = 'Aqabat Dala''', name_ar = 'عقبة ضلع', name_tr = 'Akabe Dala',
    verification_notes = 'Research candidate for the named Abha–Al Darb mountain pass. Exact road geometry and motorcycle access are not established.'
WHERE id = 'asir-aqabat-research' AND is_published = false;

ALTER TABLE golden_roads ALTER COLUMN motorcycle_access DROP NOT NULL;
ALTER TABLE golden_roads ALTER COLUMN motorcycle_access DROP DEFAULT;
UPDATE golden_roads SET motorcycle_access = NULL
WHERE id IN ('al-hada-research', 'riyadh-thumamah-research', 'asir-aqabat-research')
  AND is_published = false AND jsonb_array_length(motorcycle_access_proof_urls) = 0;

ALTER TABLE golden_roads
  ADD CONSTRAINT golden_roads_region_fk FOREIGN KEY (region) REFERENCES golden_road_regions(code);