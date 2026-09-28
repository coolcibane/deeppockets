-- Catalogue drift, reconciled 2026-09-28: the server's seed_catalogue.sql has the Casio Scientific Calculator and the bundled catalogue did not (the audit found 75/334 on the server against 74/330 here). The server is authoritative; prices follow its formula, round(base × factor / 100) × 100 − 1 on base R299,99, at the four chains (tuckshops do not stock it). src/db/catalogueDrift.test.ts now fails on any difference between the two.
INSERT INTO `product` (`product_id`,`name`,`brand`,`category`,`pack_size`,`pack_unit`,`search_text`,`canonical_key`) VALUES ('prd-scientific-calculator','Scientific Calculator','Casio','Stationery',1,'UNIT','scientific calculator casio stationery','calculator-scientific');
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-scientific-calculator-boxer-superstores-cbd','prd-scientific-calculator','ret-boxer-superstores-cbd',27599,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-scientific-calculator-shoprite-berea','prd-scientific-calculator','ret-shoprite-berea',28799,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-scientific-calculator-checkers-overport','prd-scientific-calculator','ret-checkers-overport',29999,1788220800000,1);
--> statement-breakpoint
INSERT INTO `product_price` (`price_id`,`product_id`,`retailer_id`,`price_cents`,`observed_at`,`is_current`) VALUES ('prc-scientific-calculator-pick-n-pay-musgrave','prd-scientific-calculator','ret-pick-n-pay-musgrave',31799,1788220800000,1);
