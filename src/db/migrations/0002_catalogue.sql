CREATE TABLE `product` (
	`product_id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`brand` text,
	`category` text NOT NULL,
	`pack_size` real,
	`pack_unit` text,
	`search_text` text NOT NULL,
	`canonical_key` text NOT NULL,
	CONSTRAINT "product_pack_unit_known" CHECK(pack_unit IS NULL OR pack_unit IN ('KG','L','UNIT')),
	CONSTRAINT "product_pack_size_positive" CHECK(pack_size IS NULL OR pack_size > 0),
	CONSTRAINT "product_pack_size_complete" CHECK((pack_size IS NULL AND pack_unit IS NULL) OR (pack_size IS NOT NULL AND pack_unit IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `idx_product_category` ON `product` (`category`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_product_canonical` ON `product` (`canonical_key`);--> statement-breakpoint
CREATE TABLE `product_price` (
	`price_id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`retailer_id` text NOT NULL,
	`price_cents` integer NOT NULL,
	`observed_at` integer NOT NULL,
	`is_current` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `product`(`product_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`retailer_id`) REFERENCES `retailer`(`retailer_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "price_positive" CHECK(price_cents > 0)
);
--> statement-breakpoint
CREATE INDEX `idx_price_product` ON `product_price` (`product_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_price_one_current_per_pair` ON `product_price` (`product_id`,`retailer_id`) WHERE is_current;--> statement-breakpoint
CREATE TABLE `retailer` (
	`retailer_id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`retailer_type` text DEFAULT 'CHAIN' NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`campus_note` text,
	CONSTRAINT "retailer_type_known" CHECK(retailer_type IN ('CHAIN','TUCKSHOP'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `retailer_name_unique` ON `retailer` (`name`);
--> statement-breakpoint
-- ============================================================
-- Catalogue seed — generated from supabase/seed_catalogue.sql.
--
-- Read-only reference data: 6 retailers, 74 products,
-- 330 current prices. Prices are the seed's own derivation — a base
-- price per product times a per-retailer factor, rounded to the nearest 99c —
-- so the on-device catalogue and the server's agree row for row.
--
-- `search_text` and `canonical_key` are `buildSearchText` and
-- `canonicalProductKey` of each name, computed by the functions the app
-- itself uses, so a search on the handset scores against exactly the text the
-- domain says it should.
-- ============================================================
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-shoprite-berea','Shoprite Berea','CHAIN',-29.8489,31.0089,'Berea Centre, ~1.2km from Steve Biko campus');
--> statement-breakpoint
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-pick-n-pay-musgrave','Pick n Pay Musgrave','CHAIN',-29.8422,31.0006,'Musgrave Centre, ~2km from Steve Biko campus');
--> statement-breakpoint
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-checkers-overport','Checkers Overport','CHAIN',-29.8385,31.0106,'Overport City, ~1.8km from ML Sultan campus');
--> statement-breakpoint
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-boxer-superstores-cbd','Boxer Superstores CBD','CHAIN',-29.8587,31.0218,'Durban CBD, walkable from ML Sultan campus');
--> statement-breakpoint
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-res-corner-tuckshop','Res Corner Tuckshop','TUCKSHOP',-29.8501,31.0074,'On-campus, Steve Biko residence block');
--> statement-breakpoint
INSERT INTO `retailer` (`retailer_id`,`name`,`retailer_type`,`latitude`,`longitude`,`campus_note`) VALUES ('ret-campus-spaza','Campus Spaza','TUCKSHOP',-29.8579,31.0201,'Opposite ML Sultan campus gate');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-white-bread-loaf-700g','White Bread Loaf 700g','Albany','Bakery',0.7,'KG','white bread loaf 700g albany bakery','700g-bread-loaf-white');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-brown-bread-loaf-700g','Brown Bread Loaf 700g','Albany','Bakery',0.7,'KG','brown bread loaf 700g albany bakery','700g-bread-brown-loaf');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-maize-meal-2-5kg','Maize Meal 2.5kg','Iwisa','Staples',2.5,'KG','maize meal 2.5kg iwisa staples','2.5kg-maize-meal');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-maize-meal-5kg','Maize Meal 5kg','Iwisa','Staples',5,'KG','maize meal 5kg iwisa staples','5kg-maize-meal');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-maize-meal-10kg','Maize Meal 10kg','Ace','Staples',10,'KG','maize meal 10kg ace staples','10kg-maize-meal');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-white-rice-2kg','White Rice 2kg','Tastic','Staples',2,'KG','white rice 2kg tastic staples','2kg-rice-white');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-white-rice-5kg','White Rice 5kg','Tastic','Staples',5,'KG','white rice 5kg tastic staples','5kg-rice-white');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-brown-rice-1kg','Brown Rice 1kg','Spekko','Staples',1,'KG','brown rice 1kg spekko staples','1kg-brown-rice');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-samp-and-beans-1kg','Samp and Beans 1kg','Imbo','Staples',1,'KG','samp and beans 1kg imbo staples','1kg-and-beans-samp');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-cake-flour-2-5kg','Cake Flour 2.5kg','Snowflake','Staples',2.5,'KG','cake flour 2.5kg snowflake staples','2.5kg-cake-flour');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-spaghetti-500g','Spaghetti 500g','Fatti''s','Staples',0.5,'KG','spaghetti 500g fatti''s staples','500g-spaghetti');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-macaroni-500g','Macaroni 500g','Fatti''s','Staples',0.5,'KG','macaroni 500g fatti''s staples','500g-macaroni');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-instant-noodles-70g','Instant Noodles 70g','Maggi','Staples',0.07,'KG','instant noodles 70g maggi staples','70g-instant-noodles');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-instant-noodles-5-pack','Instant Noodles 5-pack','Maggi','Staples',0.35,'KG','instant noodles 5-pack maggi staples','5-instant-noodles-pack');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-eggs-6-pack','Eggs 6-pack','Nulaid','Protein',6,'UNIT','eggs 6-pack nulaid protein','6-eggs-pack');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-eggs-18-pack','Eggs 18-pack','Nulaid','Protein',18,'UNIT','eggs 18-pack nulaid protein','18-eggs-pack');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-eggs-30-pack','Eggs 30-pack','Nulaid','Protein',30,'UNIT','eggs 30-pack nulaid protein','30-eggs-pack');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-chicken-braai-pack-1kg','Chicken Braai Pack 1kg','Rainbow','Protein',1,'KG','chicken braai pack 1kg rainbow protein','1kg-braai-chicken-pack');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-chicken-portions-2kg','Chicken Portions 2kg','Rainbow','Protein',2,'KG','chicken portions 2kg rainbow protein','2kg-chicken-portions');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-frozen-chicken-livers-500g','Frozen Chicken Livers 500g','County Fair','Protein',0.5,'KG','frozen chicken livers 500g county fair protein','500g-chicken-frozen-livers');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-russians-500g','Russians 500g','Eskort','Protein',0.5,'KG','russians 500g eskort protein','500g-russians');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-polony-1kg','Polony 1kg','Eskort','Protein',1,'KG','polony 1kg eskort protein','1kg-polony');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-pilchards-in-tomato-sauce-400g','Pilchards in Tomato Sauce 400g','Lucky Star','Protein',0.4,'KG','pilchards in tomato sauce 400g lucky star protein','400g-in-pilchards-sauce-tomato');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-tuna-shredded-170g','Tuna Shredded 170g','John West','Protein',0.17,'KG','tuna shredded 170g john west protein','170g-shredded-tuna');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-baked-beans-410g','Baked Beans 410g','Koo','Protein',0.41,'KG','baked beans 410g koo protein','410g-baked-beans');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-peanut-butter-400g','Peanut Butter 400g','Black Cat','Protein',0.4,'KG','peanut butter 400g black cat protein','400g-butter-peanut');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-peanut-butter-800g','Peanut Butter 800g','Black Cat','Protein',0.8,'KG','peanut butter 800g black cat protein','800g-butter-peanut');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-full-cream-milk-1l','Full Cream Milk 1L','Clover','Dairy',1,'L','full cream milk 1l clover dairy','1l-cream-full-milk');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-full-cream-milk-2l','Full Cream Milk 2L','Clover','Dairy',2,'L','full cream milk 2l clover dairy','2l-cream-full-milk');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-long-life-milk-1l','Long Life Milk 1L','Long Life','Dairy',1,'L','long life milk 1l long life dairy','1l-life-long-milk');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-maas-2l','Maas 2L','Clover','Dairy',2,'L','maas 2l clover dairy','2l-maas');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-cheddar-cheese-400g','Cheddar Cheese 400g','Clover','Dairy',0.4,'KG','cheddar cheese 400g clover dairy','400g-cheddar-cheese');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-margarine-500g','Margarine 500g','Rama','Dairy',0.5,'KG','margarine 500g rama dairy','500g-margarine');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-potatoes-2kg','Potatoes 2kg',NULL,'Produce',2,'KG','potatoes 2kg produce','2kg-potatoes');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-potatoes-7kg','Potatoes 7kg',NULL,'Produce',7,'KG','potatoes 7kg produce','7kg-potatoes');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-onions-2kg','Onions 2kg',NULL,'Produce',2,'KG','onions 2kg produce','2kg-onions');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-tomatoes-1kg','Tomatoes 1kg',NULL,'Produce',1,'KG','tomatoes 1kg produce','1kg-tomatoes');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-cabbage-head','Cabbage Head',NULL,'Produce',1,'UNIT','cabbage head produce','cabbage-head');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-butternut-1kg','Butternut 1kg',NULL,'Produce',1,'KG','butternut 1kg produce','1kg-butternut');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-bananas-1kg','Bananas 1kg',NULL,'Produce',1,'KG','bananas 1kg produce','1kg-bananas');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-apples-1-5kg','Apples 1.5kg',NULL,'Produce',1.5,'KG','apples 1.5kg produce','1.5kg-apples');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-carrots-1kg','Carrots 1kg',NULL,'Produce',1,'KG','carrots 1kg produce','1kg-carrots');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-sunflower-oil-750ml','Sunflower Oil 750ml','Sunfoil','Cooking',0.75,'L','sunflower oil 750ml sunfoil cooking','750ml-oil-sunflower');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-sunflower-oil-2l','Sunflower Oil 2L','Sunfoil','Cooking',2,'L','sunflower oil 2l sunfoil cooking','2l-oil-sunflower');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-salt-1kg','Salt 1kg','Cerebos','Cooking',1,'KG','salt 1kg cerebos cooking','1kg-salt');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-white-sugar-1kg','White Sugar 1kg','Huletts','Cooking',1,'KG','white sugar 1kg huletts cooking','1kg-sugar-white');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-white-sugar-2-5kg','White Sugar 2.5kg','Huletts','Cooking',2.5,'KG','white sugar 2.5kg huletts cooking','2.5kg-sugar-white');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-tomato-sauce-700ml','Tomato Sauce 700ml','All Gold','Cooking',0.7,'L','tomato sauce 700ml all gold cooking','700ml-sauce-tomato');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-chakalaka-410g','Chakalaka 410g','Koo','Cooking',0.41,'KG','chakalaka 410g koo cooking','410g-chakalaka');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-aromat-200g','Aromat 200g','Robertsons','Cooking',0.2,'KG','aromat 200g robertsons cooking','200g-aromat');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-curry-powder-100g','Curry Powder 100g','Rajah','Cooking',0.1,'KG','curry powder 100g rajah cooking','100g-curry-powder');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-soup-powder-50g','Soup Powder 50g','Knorr','Cooking',0.05,'KG','soup powder 50g knorr cooking','50g-powder-soup');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-rooibos-teabags-80s','Rooibos Teabags 80s','Freshpak','Beverages',80,'UNIT','rooibos teabags 80s freshpak beverages','80s-rooibos-teabags');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-ceylon-teabags-100s','Ceylon Teabags 100s','Five Roses','Beverages',100,'UNIT','ceylon teabags 100s five roses beverages','100s-ceylon-teabags');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-instant-coffee-200g','Instant Coffee 200g','Ricoffy','Beverages',0.2,'KG','instant coffee 200g ricoffy beverages','200g-coffee-instant');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-instant-coffee-750g','Instant Coffee 750g','Ricoffy','Beverages',0.75,'KG','instant coffee 750g ricoffy beverages','750g-coffee-instant');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-cold-drink-2l','Cold Drink 2L','Coca-Cola','Beverages',2,'L','cold drink 2l coca-cola beverages','2l-cold-drink');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-cold-drink-500ml','Cold Drink 500ml','Coca-Cola','Beverages',0.5,'L','cold drink 500ml coca-cola beverages','500ml-cold-drink');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-orange-squash-2l','Orange Squash 2L','Oros','Beverages',2,'L','orange squash 2l oros beverages','2l-orange-squash');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-bottled-water-5l','Bottled Water 5L','Aquelle','Beverages',5,'L','bottled water 5l aquelle beverages','5l-bottled-water');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-bath-soap-175g','Bath Soap 175g','Lifebuoy','Toiletries',0.175,'KG','bath soap 175g lifebuoy toiletries','175g-bath-soap');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-bath-soap-4-pack','Bath Soap 4-pack','Lifebuoy','Toiletries',4,'UNIT','bath soap 4-pack lifebuoy toiletries','4-bath-pack-soap');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-toothpaste-100ml','Toothpaste 100ml','Colgate','Toiletries',0.1,'L','toothpaste 100ml colgate toiletries','100ml-toothpaste');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-toilet-paper-9-roll','Toilet Paper 9-roll','Baby Soft','Toiletries',9,'UNIT','toilet paper 9-roll baby soft toiletries','9-paper-roll-toilet');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-toilet-paper-4-roll','Toilet Paper 4-roll','Twinsaver','Toiletries',4,'UNIT','toilet paper 4-roll twinsaver toiletries','4-paper-roll-toilet');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-roll-on-deodorant-50ml','Roll-On Deodorant 50ml','Shield','Toiletries',0.05,'L','roll-on deodorant 50ml shield toiletries','50ml-deodorant-on-roll');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-washing-powder-1kg','Washing Powder 1kg','Sunlight','Toiletries',1,'KG','washing powder 1kg sunlight toiletries','1kg-powder-washing');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-washing-powder-2kg','Washing Powder 2kg','Omo','Toiletries',2,'KG','washing powder 2kg omo toiletries','2kg-powder-washing');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-dishwashing-liquid-750ml','Dishwashing Liquid 750ml','Sunlight','Toiletries',0.75,'L','dishwashing liquid 750ml sunlight toiletries','750ml-dishwashing-liquid');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-shampoo-400ml','Shampoo 400ml','Dove','Toiletries',0.4,'L','shampoo 400ml dove toiletries','400ml-shampoo');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-a4-exam-pad-72-page','A4 Exam Pad 72 page','Croxley','Stationery',1,'UNIT','a4 exam pad 72 page croxley stationery','72-a4-exam-pad-page');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-a4-lever-arch-file','A4 Lever Arch File','Croxley','Stationery',1,'UNIT','a4 lever arch file croxley stationery','a4-arch-file-lever');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-ballpoint-pens-10-pack','Ballpoint Pens 10-pack','BIC','Stationery',10,'UNIT','ballpoint pens 10-pack bic stationery','10-ballpoint-pack-pens');
--> statement-breakpoint
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-usb-flash-drive-32gb','USB Flash Drive 32GB','Kingston','Stationery',1,'UNIT','usb flash drive 32gb kingston stationery','32gb-drive-flash-usb');
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-shoprite-berea','prd-white-bread-loaf-700g','ret-shoprite-berea',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-pick-n-pay-musgrave','prd-white-bread-loaf-700g','ret-pick-n-pay-musgrave',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-checkers-overport','prd-white-bread-loaf-700g','ret-checkers-overport',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-boxer-superstores-cbd','prd-white-bread-loaf-700g','ret-boxer-superstores-cbd',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-res-corner-tuckshop','prd-white-bread-loaf-700g','ret-res-corner-tuckshop',2599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-bread-loaf-700g-campus-spaza','prd-white-bread-loaf-700g','ret-campus-spaza',2499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-shoprite-berea','prd-brown-bread-loaf-700g','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-pick-n-pay-musgrave','prd-brown-bread-loaf-700g','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-checkers-overport','prd-brown-bread-loaf-700g','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-boxer-superstores-cbd','prd-brown-bread-loaf-700g','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-res-corner-tuckshop','prd-brown-bread-loaf-700g','ret-res-corner-tuckshop',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-bread-loaf-700g-campus-spaza','prd-brown-bread-loaf-700g','ret-campus-spaza',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-shoprite-berea','prd-maize-meal-2-5kg','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-pick-n-pay-musgrave','prd-maize-meal-2-5kg','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-checkers-overport','prd-maize-meal-2-5kg','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-boxer-superstores-cbd','prd-maize-meal-2-5kg','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-res-corner-tuckshop','prd-maize-meal-2-5kg','ret-res-corner-tuckshop',5099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-2-5kg-campus-spaza','prd-maize-meal-2-5kg','ret-campus-spaza',4999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-5kg-shoprite-berea','prd-maize-meal-5kg','ret-shoprite-berea',6699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-5kg-pick-n-pay-musgrave','prd-maize-meal-5kg','ret-pick-n-pay-musgrave',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-5kg-checkers-overport','prd-maize-meal-5kg','ret-checkers-overport',6999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-5kg-boxer-superstores-cbd','prd-maize-meal-5kg','ret-boxer-superstores-cbd',6399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-10kg-shoprite-berea','prd-maize-meal-10kg','ret-shoprite-berea',12499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-10kg-pick-n-pay-musgrave','prd-maize-meal-10kg','ret-pick-n-pay-musgrave',13799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-10kg-checkers-overport','prd-maize-meal-10kg','ret-checkers-overport',12999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maize-meal-10kg-boxer-superstores-cbd','prd-maize-meal-10kg','ret-boxer-superstores-cbd',11999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-2kg-shoprite-berea','prd-white-rice-2kg','ret-shoprite-berea',4399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-2kg-pick-n-pay-musgrave','prd-white-rice-2kg','ret-pick-n-pay-musgrave',4899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-2kg-checkers-overport','prd-white-rice-2kg','ret-checkers-overport',4599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-2kg-boxer-superstores-cbd','prd-white-rice-2kg','ret-boxer-superstores-cbd',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-5kg-shoprite-berea','prd-white-rice-5kg','ret-shoprite-berea',10099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-5kg-pick-n-pay-musgrave','prd-white-rice-5kg','ret-pick-n-pay-musgrave',11099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-5kg-checkers-overport','prd-white-rice-5kg','ret-checkers-overport',10499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-rice-5kg-boxer-superstores-cbd','prd-white-rice-5kg','ret-boxer-superstores-cbd',9699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-rice-1kg-shoprite-berea','prd-brown-rice-1kg','ret-shoprite-berea',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-rice-1kg-pick-n-pay-musgrave','prd-brown-rice-1kg','ret-pick-n-pay-musgrave',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-rice-1kg-checkers-overport','prd-brown-rice-1kg','ret-checkers-overport',3299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-brown-rice-1kg-boxer-superstores-cbd','prd-brown-rice-1kg','ret-boxer-superstores-cbd',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-samp-and-beans-1kg-shoprite-berea','prd-samp-and-beans-1kg','ret-shoprite-berea',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-samp-and-beans-1kg-pick-n-pay-musgrave','prd-samp-and-beans-1kg','ret-pick-n-pay-musgrave',3099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-samp-and-beans-1kg-checkers-overport','prd-samp-and-beans-1kg','ret-checkers-overport',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-samp-and-beans-1kg-boxer-superstores-cbd','prd-samp-and-beans-1kg','ret-boxer-superstores-cbd',2699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cake-flour-2-5kg-shoprite-berea','prd-cake-flour-2-5kg','ret-shoprite-berea',3599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cake-flour-2-5kg-pick-n-pay-musgrave','prd-cake-flour-2-5kg','ret-pick-n-pay-musgrave',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cake-flour-2-5kg-checkers-overport','prd-cake-flour-2-5kg','ret-checkers-overport',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cake-flour-2-5kg-boxer-superstores-cbd','prd-cake-flour-2-5kg','ret-boxer-superstores-cbd',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-spaghetti-500g-shoprite-berea','prd-spaghetti-500g','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-spaghetti-500g-pick-n-pay-musgrave','prd-spaghetti-500g','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-spaghetti-500g-checkers-overport','prd-spaghetti-500g','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-spaghetti-500g-boxer-superstores-cbd','prd-spaghetti-500g','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-macaroni-500g-shoprite-berea','prd-macaroni-500g','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-macaroni-500g-pick-n-pay-musgrave','prd-macaroni-500g','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-macaroni-500g-checkers-overport','prd-macaroni-500g','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-macaroni-500g-boxer-superstores-cbd','prd-macaroni-500g','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-shoprite-berea','prd-instant-noodles-70g','ret-shoprite-berea',899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-pick-n-pay-musgrave','prd-instant-noodles-70g','ret-pick-n-pay-musgrave',999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-checkers-overport','prd-instant-noodles-70g','ret-checkers-overport',899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-boxer-superstores-cbd','prd-instant-noodles-70g','ret-boxer-superstores-cbd',799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-res-corner-tuckshop','prd-instant-noodles-70g','ret-res-corner-tuckshop',1199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-70g-campus-spaza','prd-instant-noodles-70g','ret-campus-spaza',1099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-5-pack-shoprite-berea','prd-instant-noodles-5-pack','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-5-pack-pick-n-pay-musgrave','prd-instant-noodles-5-pack','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-5-pack-checkers-overport','prd-instant-noodles-5-pack','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-noodles-5-pack-boxer-superstores-cbd','prd-instant-noodles-5-pack','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-shoprite-berea','prd-eggs-6-pack','ret-shoprite-berea',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-pick-n-pay-musgrave','prd-eggs-6-pack','ret-pick-n-pay-musgrave',2599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-checkers-overport','prd-eggs-6-pack','ret-checkers-overport',2499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-boxer-superstores-cbd','prd-eggs-6-pack','ret-boxer-superstores-cbd',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-res-corner-tuckshop','prd-eggs-6-pack','ret-res-corner-tuckshop',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-6-pack-campus-spaza','prd-eggs-6-pack','ret-campus-spaza',3099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-18-pack-shoprite-berea','prd-eggs-18-pack','ret-shoprite-berea',6199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-18-pack-pick-n-pay-musgrave','prd-eggs-18-pack','ret-pick-n-pay-musgrave',6899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-18-pack-checkers-overport','prd-eggs-18-pack','ret-checkers-overport',6499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-18-pack-boxer-superstores-cbd','prd-eggs-18-pack','ret-boxer-superstores-cbd',5999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-30-pack-shoprite-berea','prd-eggs-30-pack','ret-shoprite-berea',9599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-30-pack-pick-n-pay-musgrave','prd-eggs-30-pack','ret-pick-n-pay-musgrave',10599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-30-pack-checkers-overport','prd-eggs-30-pack','ret-checkers-overport',9999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-eggs-30-pack-boxer-superstores-cbd','prd-eggs-30-pack','ret-boxer-superstores-cbd',9199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-braai-pack-1kg-shoprite-berea','prd-chicken-braai-pack-1kg','ret-shoprite-berea',8599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-braai-pack-1kg-pick-n-pay-musgrave','prd-chicken-braai-pack-1kg','ret-pick-n-pay-musgrave',9499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-braai-pack-1kg-checkers-overport','prd-chicken-braai-pack-1kg','ret-checkers-overport',8999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-braai-pack-1kg-boxer-superstores-cbd','prd-chicken-braai-pack-1kg','ret-boxer-superstores-cbd',8299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-portions-2kg-shoprite-berea','prd-chicken-portions-2kg','ret-shoprite-berea',15399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-portions-2kg-pick-n-pay-musgrave','prd-chicken-portions-2kg','ret-pick-n-pay-musgrave',16999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-portions-2kg-checkers-overport','prd-chicken-portions-2kg','ret-checkers-overport',15999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chicken-portions-2kg-boxer-superstores-cbd','prd-chicken-portions-2kg','ret-boxer-superstores-cbd',14699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-frozen-chicken-livers-500g-shoprite-berea','prd-frozen-chicken-livers-500g','ret-shoprite-berea',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-frozen-chicken-livers-500g-pick-n-pay-musgrave','prd-frozen-chicken-livers-500g','ret-pick-n-pay-musgrave',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-frozen-chicken-livers-500g-checkers-overport','prd-frozen-chicken-livers-500g','ret-checkers-overport',3299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-frozen-chicken-livers-500g-boxer-superstores-cbd','prd-frozen-chicken-livers-500g','ret-boxer-superstores-cbd',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-russians-500g-shoprite-berea','prd-russians-500g','ret-shoprite-berea',5299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-russians-500g-pick-n-pay-musgrave','prd-russians-500g','ret-pick-n-pay-musgrave',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-russians-500g-checkers-overport','prd-russians-500g','ret-checkers-overport',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-russians-500g-boxer-superstores-cbd','prd-russians-500g','ret-boxer-superstores-cbd',5099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-polony-1kg-shoprite-berea','prd-polony-1kg','ret-shoprite-berea',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-polony-1kg-pick-n-pay-musgrave','prd-polony-1kg','ret-pick-n-pay-musgrave',6399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-polony-1kg-checkers-overport','prd-polony-1kg','ret-checkers-overport',5999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-polony-1kg-boxer-superstores-cbd','prd-polony-1kg','ret-boxer-superstores-cbd',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-shoprite-berea','prd-pilchards-in-tomato-sauce-400g','ret-shoprite-berea',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-pick-n-pay-musgrave','prd-pilchards-in-tomato-sauce-400g','ret-pick-n-pay-musgrave',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-checkers-overport','prd-pilchards-in-tomato-sauce-400g','ret-checkers-overport',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-boxer-superstores-cbd','prd-pilchards-in-tomato-sauce-400g','ret-boxer-superstores-cbd',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-res-corner-tuckshop','prd-pilchards-in-tomato-sauce-400g','ret-res-corner-tuckshop',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-pilchards-in-tomato-sauce-400g-campus-spaza','prd-pilchards-in-tomato-sauce-400g','ret-campus-spaza',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tuna-shredded-170g-shoprite-berea','prd-tuna-shredded-170g','ret-shoprite-berea',2699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tuna-shredded-170g-pick-n-pay-musgrave','prd-tuna-shredded-170g','ret-pick-n-pay-musgrave',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tuna-shredded-170g-checkers-overport','prd-tuna-shredded-170g','ret-checkers-overport',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tuna-shredded-170g-boxer-superstores-cbd','prd-tuna-shredded-170g','ret-boxer-superstores-cbd',2599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-shoprite-berea','prd-baked-beans-410g','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-pick-n-pay-musgrave','prd-baked-beans-410g','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-checkers-overport','prd-baked-beans-410g','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-boxer-superstores-cbd','prd-baked-beans-410g','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-res-corner-tuckshop','prd-baked-beans-410g','ret-res-corner-tuckshop',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-baked-beans-410g-campus-spaza','prd-baked-beans-410g','ret-campus-spaza',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-400g-shoprite-berea','prd-peanut-butter-400g','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-400g-pick-n-pay-musgrave','prd-peanut-butter-400g','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-400g-checkers-overport','prd-peanut-butter-400g','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-400g-boxer-superstores-cbd','prd-peanut-butter-400g','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-800g-shoprite-berea','prd-peanut-butter-800g','ret-shoprite-berea',6699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-800g-pick-n-pay-musgrave','prd-peanut-butter-800g','ret-pick-n-pay-musgrave',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-800g-checkers-overport','prd-peanut-butter-800g','ret-checkers-overport',6999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-peanut-butter-800g-boxer-superstores-cbd','prd-peanut-butter-800g','ret-boxer-superstores-cbd',6399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-shoprite-berea','prd-full-cream-milk-1l','ret-shoprite-berea',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-pick-n-pay-musgrave','prd-full-cream-milk-1l','ret-pick-n-pay-musgrave',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-checkers-overport','prd-full-cream-milk-1l','ret-checkers-overport',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-boxer-superstores-cbd','prd-full-cream-milk-1l','ret-boxer-superstores-cbd',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-res-corner-tuckshop','prd-full-cream-milk-1l','ret-res-corner-tuckshop',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-1l-campus-spaza','prd-full-cream-milk-1l','ret-campus-spaza',2699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-2l-shoprite-berea','prd-full-cream-milk-2l','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-2l-pick-n-pay-musgrave','prd-full-cream-milk-2l','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-2l-checkers-overport','prd-full-cream-milk-2l','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-full-cream-milk-2l-boxer-superstores-cbd','prd-full-cream-milk-2l','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-long-life-milk-1l-shoprite-berea','prd-long-life-milk-1l','ret-shoprite-berea',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-long-life-milk-1l-pick-n-pay-musgrave','prd-long-life-milk-1l','ret-pick-n-pay-musgrave',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-long-life-milk-1l-checkers-overport','prd-long-life-milk-1l','ret-checkers-overport',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-long-life-milk-1l-boxer-superstores-cbd','prd-long-life-milk-1l','ret-boxer-superstores-cbd',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maas-2l-shoprite-berea','prd-maas-2l','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maas-2l-pick-n-pay-musgrave','prd-maas-2l','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maas-2l-checkers-overport','prd-maas-2l','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-maas-2l-boxer-superstores-cbd','prd-maas-2l','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cheddar-cheese-400g-shoprite-berea','prd-cheddar-cheese-400g','ret-shoprite-berea',7699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cheddar-cheese-400g-pick-n-pay-musgrave','prd-cheddar-cheese-400g','ret-pick-n-pay-musgrave',8499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cheddar-cheese-400g-checkers-overport','prd-cheddar-cheese-400g','ret-checkers-overport',7999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cheddar-cheese-400g-boxer-superstores-cbd','prd-cheddar-cheese-400g','ret-boxer-superstores-cbd',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-margarine-500g-shoprite-berea','prd-margarine-500g','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-margarine-500g-pick-n-pay-musgrave','prd-margarine-500g','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-margarine-500g-checkers-overport','prd-margarine-500g','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-margarine-500g-boxer-superstores-cbd','prd-margarine-500g','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-2kg-shoprite-berea','prd-potatoes-2kg','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-2kg-pick-n-pay-musgrave','prd-potatoes-2kg','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-2kg-checkers-overport','prd-potatoes-2kg','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-2kg-boxer-superstores-cbd','prd-potatoes-2kg','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-7kg-shoprite-berea','prd-potatoes-7kg','ret-shoprite-berea',9599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-7kg-pick-n-pay-musgrave','prd-potatoes-7kg','ret-pick-n-pay-musgrave',10599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-7kg-checkers-overport','prd-potatoes-7kg','ret-checkers-overport',9999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-potatoes-7kg-boxer-superstores-cbd','prd-potatoes-7kg','ret-boxer-superstores-cbd',9199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-onions-2kg-shoprite-berea','prd-onions-2kg','ret-shoprite-berea',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-onions-2kg-pick-n-pay-musgrave','prd-onions-2kg','ret-pick-n-pay-musgrave',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-onions-2kg-checkers-overport','prd-onions-2kg','ret-checkers-overport',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-onions-2kg-boxer-superstores-cbd','prd-onions-2kg','ret-boxer-superstores-cbd',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomatoes-1kg-shoprite-berea','prd-tomatoes-1kg','ret-shoprite-berea',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomatoes-1kg-pick-n-pay-musgrave','prd-tomatoes-1kg','ret-pick-n-pay-musgrave',2599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomatoes-1kg-checkers-overport','prd-tomatoes-1kg','ret-checkers-overport',2499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomatoes-1kg-boxer-superstores-cbd','prd-tomatoes-1kg','ret-boxer-superstores-cbd',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cabbage-head-shoprite-berea','prd-cabbage-head','ret-shoprite-berea',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cabbage-head-pick-n-pay-musgrave','prd-cabbage-head','ret-pick-n-pay-musgrave',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cabbage-head-checkers-overport','prd-cabbage-head','ret-checkers-overport',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cabbage-head-boxer-superstores-cbd','prd-cabbage-head','ret-boxer-superstores-cbd',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-butternut-1kg-shoprite-berea','prd-butternut-1kg','ret-shoprite-berea',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-butternut-1kg-pick-n-pay-musgrave','prd-butternut-1kg','ret-pick-n-pay-musgrave',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-butternut-1kg-checkers-overport','prd-butternut-1kg','ret-checkers-overport',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-butternut-1kg-boxer-superstores-cbd','prd-butternut-1kg','ret-boxer-superstores-cbd',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bananas-1kg-shoprite-berea','prd-bananas-1kg','ret-shoprite-berea',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bananas-1kg-pick-n-pay-musgrave','prd-bananas-1kg','ret-pick-n-pay-musgrave',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bananas-1kg-checkers-overport','prd-bananas-1kg','ret-checkers-overport',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bananas-1kg-boxer-superstores-cbd','prd-bananas-1kg','ret-boxer-superstores-cbd',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-apples-1-5kg-shoprite-berea','prd-apples-1-5kg','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-apples-1-5kg-pick-n-pay-musgrave','prd-apples-1-5kg','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-apples-1-5kg-checkers-overport','prd-apples-1-5kg','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-apples-1-5kg-boxer-superstores-cbd','prd-apples-1-5kg','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-carrots-1kg-shoprite-berea','prd-carrots-1kg','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-carrots-1kg-pick-n-pay-musgrave','prd-carrots-1kg','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-carrots-1kg-checkers-overport','prd-carrots-1kg','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-carrots-1kg-boxer-superstores-cbd','prd-carrots-1kg','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-shoprite-berea','prd-sunflower-oil-750ml','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-pick-n-pay-musgrave','prd-sunflower-oil-750ml','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-checkers-overport','prd-sunflower-oil-750ml','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-boxer-superstores-cbd','prd-sunflower-oil-750ml','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-res-corner-tuckshop','prd-sunflower-oil-750ml','ret-res-corner-tuckshop',4499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-750ml-campus-spaza','prd-sunflower-oil-750ml','ret-campus-spaza',4299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-2l-shoprite-berea','prd-sunflower-oil-2l','ret-shoprite-berea',8199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-2l-pick-n-pay-musgrave','prd-sunflower-oil-2l','ret-pick-n-pay-musgrave',8999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-2l-checkers-overport','prd-sunflower-oil-2l','ret-checkers-overport',8499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-sunflower-oil-2l-boxer-superstores-cbd','prd-sunflower-oil-2l','ret-boxer-superstores-cbd',7799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-salt-1kg-shoprite-berea','prd-salt-1kg','ret-shoprite-berea',1199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-salt-1kg-pick-n-pay-musgrave','prd-salt-1kg','ret-pick-n-pay-musgrave',1399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-salt-1kg-checkers-overport','prd-salt-1kg','ret-checkers-overport',1299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-salt-1kg-boxer-superstores-cbd','prd-salt-1kg','ret-boxer-superstores-cbd',1199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-shoprite-berea','prd-white-sugar-1kg','ret-shoprite-berea',2299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-pick-n-pay-musgrave','prd-white-sugar-1kg','ret-pick-n-pay-musgrave',2499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-checkers-overport','prd-white-sugar-1kg','ret-checkers-overport',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-boxer-superstores-cbd','prd-white-sugar-1kg','ret-boxer-superstores-cbd',2199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-res-corner-tuckshop','prd-white-sugar-1kg','ret-res-corner-tuckshop',3099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-1kg-campus-spaza','prd-white-sugar-1kg','ret-campus-spaza',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-2-5kg-shoprite-berea','prd-white-sugar-2-5kg','ret-shoprite-berea',5299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-2-5kg-pick-n-pay-musgrave','prd-white-sugar-2-5kg','ret-pick-n-pay-musgrave',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-2-5kg-checkers-overport','prd-white-sugar-2-5kg','ret-checkers-overport',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-white-sugar-2-5kg-boxer-superstores-cbd','prd-white-sugar-2-5kg','ret-boxer-superstores-cbd',5099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomato-sauce-700ml-shoprite-berea','prd-tomato-sauce-700ml','ret-shoprite-berea',3399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomato-sauce-700ml-pick-n-pay-musgrave','prd-tomato-sauce-700ml','ret-pick-n-pay-musgrave',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomato-sauce-700ml-checkers-overport','prd-tomato-sauce-700ml','ret-checkers-overport',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-tomato-sauce-700ml-boxer-superstores-cbd','prd-tomato-sauce-700ml','ret-boxer-superstores-cbd',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chakalaka-410g-shoprite-berea','prd-chakalaka-410g','ret-shoprite-berea',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chakalaka-410g-pick-n-pay-musgrave','prd-chakalaka-410g','ret-pick-n-pay-musgrave',2099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chakalaka-410g-checkers-overport','prd-chakalaka-410g','ret-checkers-overport',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-chakalaka-410g-boxer-superstores-cbd','prd-chakalaka-410g','ret-boxer-superstores-cbd',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-aromat-200g-shoprite-berea','prd-aromat-200g','ret-shoprite-berea',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-aromat-200g-pick-n-pay-musgrave','prd-aromat-200g','ret-pick-n-pay-musgrave',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-aromat-200g-checkers-overport','prd-aromat-200g','ret-checkers-overport',3299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-aromat-200g-boxer-superstores-cbd','prd-aromat-200g','ret-boxer-superstores-cbd',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-curry-powder-100g-shoprite-berea','prd-curry-powder-100g','ret-shoprite-berea',1599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-curry-powder-100g-pick-n-pay-musgrave','prd-curry-powder-100g','ret-pick-n-pay-musgrave',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-curry-powder-100g-checkers-overport','prd-curry-powder-100g','ret-checkers-overport',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-curry-powder-100g-boxer-superstores-cbd','prd-curry-powder-100g','ret-boxer-superstores-cbd',1599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-shoprite-berea','prd-soup-powder-50g','ret-shoprite-berea',899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-pick-n-pay-musgrave','prd-soup-powder-50g','ret-pick-n-pay-musgrave',999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-checkers-overport','prd-soup-powder-50g','ret-checkers-overport',899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-boxer-superstores-cbd','prd-soup-powder-50g','ret-boxer-superstores-cbd',799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-res-corner-tuckshop','prd-soup-powder-50g','ret-res-corner-tuckshop',1199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-soup-powder-50g-campus-spaza','prd-soup-powder-50g','ret-campus-spaza',1099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-rooibos-teabags-80s-shoprite-berea','prd-rooibos-teabags-80s','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-rooibos-teabags-80s-pick-n-pay-musgrave','prd-rooibos-teabags-80s','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-rooibos-teabags-80s-checkers-overport','prd-rooibos-teabags-80s','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-rooibos-teabags-80s-boxer-superstores-cbd','prd-rooibos-teabags-80s','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ceylon-teabags-100s-shoprite-berea','prd-ceylon-teabags-100s','ret-shoprite-berea',4299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ceylon-teabags-100s-pick-n-pay-musgrave','prd-ceylon-teabags-100s','ret-pick-n-pay-musgrave',4799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ceylon-teabags-100s-checkers-overport','prd-ceylon-teabags-100s','ret-checkers-overport',4499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ceylon-teabags-100s-boxer-superstores-cbd','prd-ceylon-teabags-100s','ret-boxer-superstores-cbd',4099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-shoprite-berea','prd-instant-coffee-200g','ret-shoprite-berea',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-pick-n-pay-musgrave','prd-instant-coffee-200g','ret-pick-n-pay-musgrave',6399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-checkers-overport','prd-instant-coffee-200g','ret-checkers-overport',5999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-boxer-superstores-cbd','prd-instant-coffee-200g','ret-boxer-superstores-cbd',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-res-corner-tuckshop','prd-instant-coffee-200g','ret-res-corner-tuckshop',7699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-200g-campus-spaza','prd-instant-coffee-200g','ret-campus-spaza',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-750g-shoprite-berea','prd-instant-coffee-750g','ret-shoprite-berea',17299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-750g-pick-n-pay-musgrave','prd-instant-coffee-750g','ret-pick-n-pay-musgrave',19099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-750g-checkers-overport','prd-instant-coffee-750g','ret-checkers-overport',17999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-instant-coffee-750g-boxer-superstores-cbd','prd-instant-coffee-750g','ret-boxer-superstores-cbd',16599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-shoprite-berea','prd-cold-drink-2l','ret-shoprite-berea',2599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-pick-n-pay-musgrave','prd-cold-drink-2l','ret-pick-n-pay-musgrave',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-checkers-overport','prd-cold-drink-2l','ret-checkers-overport',2699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-boxer-superstores-cbd','prd-cold-drink-2l','ret-boxer-superstores-cbd',2499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-res-corner-tuckshop','prd-cold-drink-2l','ret-res-corner-tuckshop',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-2l-campus-spaza','prd-cold-drink-2l','ret-campus-spaza',3299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-shoprite-berea','prd-cold-drink-500ml','ret-shoprite-berea',1399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-pick-n-pay-musgrave','prd-cold-drink-500ml','ret-pick-n-pay-musgrave',1599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-checkers-overport','prd-cold-drink-500ml','ret-checkers-overport',1499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-boxer-superstores-cbd','prd-cold-drink-500ml','ret-boxer-superstores-cbd',1399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-res-corner-tuckshop','prd-cold-drink-500ml','ret-res-corner-tuckshop',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-cold-drink-500ml-campus-spaza','prd-cold-drink-500ml','ret-campus-spaza',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-orange-squash-2l-shoprite-berea','prd-orange-squash-2l','ret-shoprite-berea',4799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-orange-squash-2l-pick-n-pay-musgrave','prd-orange-squash-2l','ret-pick-n-pay-musgrave',5299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-orange-squash-2l-checkers-overport','prd-orange-squash-2l','ret-checkers-overport',4999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-orange-squash-2l-boxer-superstores-cbd','prd-orange-squash-2l','ret-boxer-superstores-cbd',4599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bottled-water-5l-shoprite-berea','prd-bottled-water-5l','ret-shoprite-berea',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bottled-water-5l-pick-n-pay-musgrave','prd-bottled-water-5l','ret-pick-n-pay-musgrave',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bottled-water-5l-checkers-overport','prd-bottled-water-5l','ret-checkers-overport',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bottled-water-5l-boxer-superstores-cbd','prd-bottled-water-5l','ret-boxer-superstores-cbd',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-shoprite-berea','prd-bath-soap-175g','ret-shoprite-berea',1499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-pick-n-pay-musgrave','prd-bath-soap-175g','ret-pick-n-pay-musgrave',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-checkers-overport','prd-bath-soap-175g','ret-checkers-overport',1599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-boxer-superstores-cbd','prd-bath-soap-175g','ret-boxer-superstores-cbd',1499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-res-corner-tuckshop','prd-bath-soap-175g','ret-res-corner-tuckshop',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-175g-campus-spaza','prd-bath-soap-175g','ret-campus-spaza',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-4-pack-shoprite-berea','prd-bath-soap-4-pack','ret-shoprite-berea',5299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-4-pack-pick-n-pay-musgrave','prd-bath-soap-4-pack','ret-pick-n-pay-musgrave',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-4-pack-checkers-overport','prd-bath-soap-4-pack','ret-checkers-overport',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-bath-soap-4-pack-boxer-superstores-cbd','prd-bath-soap-4-pack','ret-boxer-superstores-cbd',5099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toothpaste-100ml-shoprite-berea','prd-toothpaste-100ml','ret-shoprite-berea',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toothpaste-100ml-pick-n-pay-musgrave','prd-toothpaste-100ml','ret-pick-n-pay-musgrave',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toothpaste-100ml-checkers-overport','prd-toothpaste-100ml','ret-checkers-overport',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toothpaste-100ml-boxer-superstores-cbd','prd-toothpaste-100ml','ret-boxer-superstores-cbd',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-9-roll-shoprite-berea','prd-toilet-paper-9-roll','ret-shoprite-berea',7699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-9-roll-pick-n-pay-musgrave','prd-toilet-paper-9-roll','ret-pick-n-pay-musgrave',8499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-9-roll-checkers-overport','prd-toilet-paper-9-roll','ret-checkers-overport',7999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-9-roll-boxer-superstores-cbd','prd-toilet-paper-9-roll','ret-boxer-superstores-cbd',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-shoprite-berea','prd-toilet-paper-4-roll','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-pick-n-pay-musgrave','prd-toilet-paper-4-roll','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-checkers-overport','prd-toilet-paper-4-roll','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-boxer-superstores-cbd','prd-toilet-paper-4-roll','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-res-corner-tuckshop','prd-toilet-paper-4-roll','ret-res-corner-tuckshop',5099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-toilet-paper-4-roll-campus-spaza','prd-toilet-paper-4-roll','ret-campus-spaza',4999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-roll-on-deodorant-50ml-shoprite-berea','prd-roll-on-deodorant-50ml','ret-shoprite-berea',2899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-roll-on-deodorant-50ml-pick-n-pay-musgrave','prd-roll-on-deodorant-50ml','ret-pick-n-pay-musgrave',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-roll-on-deodorant-50ml-checkers-overport','prd-roll-on-deodorant-50ml','ret-checkers-overport',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-roll-on-deodorant-50ml-boxer-superstores-cbd','prd-roll-on-deodorant-50ml','ret-boxer-superstores-cbd',2799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-1kg-shoprite-berea','prd-washing-powder-1kg','ret-shoprite-berea',4299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-1kg-pick-n-pay-musgrave','prd-washing-powder-1kg','ret-pick-n-pay-musgrave',4799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-1kg-checkers-overport','prd-washing-powder-1kg','ret-checkers-overport',4499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-1kg-boxer-superstores-cbd','prd-washing-powder-1kg','ret-boxer-superstores-cbd',4099,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-2kg-shoprite-berea','prd-washing-powder-2kg','ret-shoprite-berea',7699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-2kg-pick-n-pay-musgrave','prd-washing-powder-2kg','ret-pick-n-pay-musgrave',8499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-2kg-checkers-overport','prd-washing-powder-2kg','ret-checkers-overport',7999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-washing-powder-2kg-boxer-superstores-cbd','prd-washing-powder-2kg','ret-boxer-superstores-cbd',7399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-dishwashing-liquid-750ml-shoprite-berea','prd-dishwashing-liquid-750ml','ret-shoprite-berea',3199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-dishwashing-liquid-750ml-pick-n-pay-musgrave','prd-dishwashing-liquid-750ml','ret-pick-n-pay-musgrave',3499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-dishwashing-liquid-750ml-checkers-overport','prd-dishwashing-liquid-750ml','ret-checkers-overport',3299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-dishwashing-liquid-750ml-boxer-superstores-cbd','prd-dishwashing-liquid-750ml','ret-boxer-superstores-cbd',2999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-shampoo-400ml-shoprite-berea','prd-shampoo-400ml','ret-shoprite-berea',5799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-shampoo-400ml-pick-n-pay-musgrave','prd-shampoo-400ml','ret-pick-n-pay-musgrave',6399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-shampoo-400ml-checkers-overport','prd-shampoo-400ml','ret-checkers-overport',5999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-shampoo-400ml-boxer-superstores-cbd','prd-shampoo-400ml','ret-boxer-superstores-cbd',5499,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-shoprite-berea','prd-a4-exam-pad-72-page','ret-shoprite-berea',1799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-pick-n-pay-musgrave','prd-a4-exam-pad-72-page','ret-pick-n-pay-musgrave',1999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-checkers-overport','prd-a4-exam-pad-72-page','ret-checkers-overport',1899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-boxer-superstores-cbd','prd-a4-exam-pad-72-page','ret-boxer-superstores-cbd',1699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-res-corner-tuckshop','prd-a4-exam-pad-72-page','ret-res-corner-tuckshop',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-exam-pad-72-page-campus-spaza','prd-a4-exam-pad-72-page','ret-campus-spaza',2399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-lever-arch-file-shoprite-berea','prd-a4-lever-arch-file','ret-shoprite-berea',4799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-lever-arch-file-pick-n-pay-musgrave','prd-a4-lever-arch-file','ret-pick-n-pay-musgrave',5299,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-lever-arch-file-checkers-overport','prd-a4-lever-arch-file','ret-checkers-overport',4999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-a4-lever-arch-file-boxer-superstores-cbd','prd-a4-lever-arch-file','ret-boxer-superstores-cbd',4599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ballpoint-pens-10-pack-shoprite-berea','prd-ballpoint-pens-10-pack','ret-shoprite-berea',3799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ballpoint-pens-10-pack-pick-n-pay-musgrave','prd-ballpoint-pens-10-pack','ret-pick-n-pay-musgrave',4199,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ballpoint-pens-10-pack-checkers-overport','prd-ballpoint-pens-10-pack','ret-checkers-overport',3999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-ballpoint-pens-10-pack-boxer-superstores-cbd','prd-ballpoint-pens-10-pack','ret-boxer-superstores-cbd',3699,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-usb-flash-drive-32gb-shoprite-berea','prd-usb-flash-drive-32gb','ret-shoprite-berea',14399,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-usb-flash-drive-32gb-pick-n-pay-musgrave','prd-usb-flash-drive-32gb','ret-pick-n-pay-musgrave',15899,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-usb-flash-drive-32gb-checkers-overport','prd-usb-flash-drive-32gb','ret-checkers-overport',14999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-usb-flash-drive-32gb-boxer-superstores-cbd','prd-usb-flash-drive-32gb','ret-boxer-superstores-cbd',13799,1788220800000,1);
