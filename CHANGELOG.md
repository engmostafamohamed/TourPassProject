# Changelog

## [1.1.0](https://github.com/engmostafamohamed/TourPassProject/compare/v1.0.0...v1.1.0) (2026-12-19)


### Features

* **availability:** lock the departure row before taking seats (TP-99) ([a68549c](https://github.com/engmostafamohamed/TourPassProject/commit/a68549c9b96f7b8d21de20616a335463aa156925))
* **availability:** lock the departure row before taking seats (TP-99) ([f83b633](https://github.com/engmostafamohamed/TourPassProject/commit/f83b633974f1c7e053c236796b4eb79eec167862))
* **booking:** book a trip (TP-41) ([31c4581](https://github.com/engmostafamohamed/TourPassProject/commit/31c4581bd141f5a559c4b9b35b66db0ae7aff926))
* **booking:** choose add-ons, step two of the booking flow (TP-43) ([f6d376b](https://github.com/engmostafamohamed/TourPassProject/commit/f6d376b792cc8512d5debba5b064791cf6be4325))
* **booking:** choose add-ons, step two of the booking flow (TP-43) ([0a0c0e3](https://github.com/engmostafamohamed/TourPassProject/commit/0a0c0e339efff9c1912ceec820beff7400f3f1b1))
* **booking:** enter traveller details, step three of the booking flow (TP-44) ([30fe69e](https://github.com/engmostafamohamed/TourPassProject/commit/30fe69e76dff8f47d72f7c395e2a6592abc83c75))
* **booking:** enter traveller details, step three of the booking flow (TP-44) ([3c9c661](https://github.com/engmostafamohamed/TourPassProject/commit/3c9c661be116410b8775708c8f9affc9f7727db5))
* **payments:** pay the deposit or the full amount (TP-45) ([9981b3f](https://github.com/engmostafamohamed/TourPassProject/commit/9981b3f96cec5b770033c0fb4c144cad7d195b31))
* **payments:** put Paymob behind the PaymentGateway port (TP-100) ([03a76de](https://github.com/engmostafamohamed/TourPassProject/commit/03a76def9f445340c7a8546e2a2d7df652f5878d))
* **payments:** put Paymob behind the port, and re-land the stranded TP-41 (TP-100) ([b49a138](https://github.com/engmostafamohamed/TourPassProject/commit/b49a138dc7393e7e09c0ba1d24d17c9ef9c770f6))
* **payments:** receive and verify the payment webhook (TP-101) ([1cb3aee](https://github.com/engmostafamohamed/TourPassProject/commit/1cb3aeefe6a3160742b1387b91b38fb842bb0b49))
* **payments:** receive the webhook and take the deposit (TP-101, TP-45) ([2f2fc6f](https://github.com/engmostafamohamed/TourPassProject/commit/2f2fc6f5dbdf57e1b6fc678a35200dc6b7fa59ae))


### Fixes

* **api:** name the right sub-task on the add-ons integration test (TP-43) ([1aa5d8a](https://github.com/engmostafamohamed/TourPassProject/commit/1aa5d8a5a70eca408931e5b84ecbe890b7960719))
* **api:** the TP-42 integration test builds its own data (TP-313) ([9bce046](https://github.com/engmostafamohamed/TourPassProject/commit/9bce04633ee9d83839af7fe57215b459ca11e42b))
* **api:** the TP-42 integration test builds its own data (TP-313) ([ec3b220](https://github.com/engmostafamohamed/TourPassProject/commit/ec3b220dbc93f4463763ade114c8df6011d010b1))
* **infra:** docker compose up now produces a working stack (TP-41) ([7916d06](https://github.com/engmostafamohamed/TourPassProject/commit/7916d0693c90b9099a8c85179880115322f0b219))
* **pricing:** the extras leaked the margin and billed a night too many (TP-43) ([5b05656](https://github.com/engmostafamohamed/TourPassProject/commit/5b0565665a2a92af6070beed5ec5803137b145fd))
* **pricing:** the extras leaked the margin and billed a night too many (TP-43) ([7f8bf98](https://github.com/engmostafamohamed/TourPassProject/commit/7f8bf98bb8eca6693ccfd633cbce0a70b91c543f))

## 1.0.0 (2026-12-17)


### Features

* **availability:** departures and seats left, as stored rows (TP-35) ([5cbecba](https://github.com/engmostafamohamed/TourPassProject/commit/5cbecba6ca3072f795a84fb30971efe9061a5630))
* **booking:** choose a date and travellers, the first booking page (TP-42) ([60d0646](https://github.com/engmostafamohamed/TourPassProject/commit/60d0646cf96e41fb806acd9397800945df480e0e))
* **booking:** declare the booking and payment state machines (TP-370) ([a38300b](https://github.com/engmostafamohamed/TourPassProject/commit/a38300b59152688e26a6967c591fd79c0cd9d46e))
* **booking:** the booking and payment state machines, and D31's stale status lists (TP-370) ([5fafa26](https://github.com/engmostafamohamed/TourPassProject/commit/5fafa26786d5eb98b0ecec04c78a6ce3c993f9b8))
* **catalog:** the first screen — browse and filter programmes (TP-33) ([c178619](https://github.com/engmostafamohamed/TourPassProject/commit/c178619d15c0d47d4212bfad8f2429cfb3c5a6ee))
* **catalog:** the first screen — browse and filter programmes (TP-33) ([2694916](https://github.com/engmostafamohamed/TourPassProject/commit/2694916133c2478f55b89fc0537fbc9a01364924))
* **catalog:** the programme page — price, terms, day by day and the guide (TP-34) ([aaee486](https://github.com/engmostafamohamed/TourPassProject/commit/aaee486baa5e473afdb000a799aa1f6b3c631cb0))
* **catalog:** the programme page — price, terms, day by day and the guide (TP-34) ([5df5b85](https://github.com/engmostafamohamed/TourPassProject/commit/5df5b85614c2ba5bbd0d17d24c9d0606542518cf))
* **customers:** a customer gets a password, at the end of booking (D38) ([45ee063](https://github.com/engmostafamohamed/TourPassProject/commit/45ee0633bb77bc163f01c22e7d0e884f1d3a5914))
* **customers:** customer sign-in, the account, and sessions you can withdraw (TP-48, TP-424, TP-102) ([34708ff](https://github.com/engmostafamohamed/TourPassProject/commit/34708ff61a33a10cf2ff9437c295fa8bb981167b))
* **customers:** the account, sign-in, and sessions you can withdraw (TP-48) ([3c69e86](https://github.com/engmostafamohamed/TourPassProject/commit/3c69e86c19b5ab6e6d1ca83e1ab0a98f8aa74635))
* **iam:** the permission catalogue and the guard that enforces it (TP-104) ([1bfbe23](https://github.com/engmostafamohamed/TourPassProject/commit/1bfbe23440c26af13cb4718461913c85948306bc))
* **infra:** create the backend and frontend workspaces (TP-82) ([db37235](https://github.com/engmostafamohamed/TourPassProject/commit/db37235009af80865b3e4c8d74f2944da8b11af5))
* **infra:** create the backend and frontend workspaces (TP-82) ([47709f3](https://github.com/engmostafamohamed/TourPassProject/commit/47709f39ece9a7b25e40c2346d90740b3d0ccdfa))
* **infra:** run the whole product on Docker from one command (TP-84) ([02bce7d](https://github.com/engmostafamohamed/TourPassProject/commit/02bce7d9773079ce7d9d31b3d01484ee938cc281))
* **infra:** run the whole product on Docker from one command (TP-84) ([76c404e](https://github.com/engmostafamohamed/TourPassProject/commit/76c404e2ead65bf76c75b0fb4e47cef57310e70e))
* **infra:** staging and production deploy, and the three things the … ([d84559d](https://github.com/engmostafamohamed/TourPassProject/commit/d84559de01f0544f6273b2530f8c110e53fcb265))
* **infra:** staging and production deploy, and the three things the API needed first (TP-85) ([c231fed](https://github.com/engmostafamohamed/TourPassProject/commit/c231fed1add32b455cecbcb04a531f75f49153dd))
* **platform:** config validation, one error shape, and request ids (TP-91) ([c2ae8b6](https://github.com/engmostafamohamed/TourPassProject/commit/c2ae8b6e9a2c31d46852502b955b91fcd6a2d287))
* **platform:** enforce the module and feature boundaries (TP-86) ([c804dd5](https://github.com/engmostafamohamed/TourPassProject/commit/c804dd5042916ac4f0918f73a62c249d11ad0cae))
* **platform:** enforce the module and feature boundaries (TP-86) ([4141276](https://github.com/engmostafamohamed/TourPassProject/commit/41412760874c66ee3992d28e7e7623daa067d569))
* **platform:** hash passwords with argon2id (TP-48) ([e8dc439](https://github.com/engmostafamohamed/TourPassProject/commit/e8dc439a4c9207c06eb01739fc0e8002f33a3ca0))
* **platform:** JSON logs that drop secrets, Sentry that waits, and /health (TP-94) ([49fd6f9](https://github.com/engmostafamohamed/TourPassProject/commit/49fd6f9807f7be0433810227a986eb2bef988c44))
* **platform:** JSON logs that drop secrets, Sentry that waits, and /health (TP-94) ([b09251a](https://github.com/engmostafamohamed/TourPassProject/commit/b09251a896ea5ca723dc3dea012f8d249617516b))
* **platform:** one OpenAPI contract per portal, and a generated client for each (TP-96) ([e507c6c](https://github.com/engmostafamohamed/TourPassProject/commit/e507c6c96da409afbc05c6dcbd50ed572a1fa76e))
* **platform:** one OpenAPI contract per portal, and a generated client for each (TP-96) ([a0eedac](https://github.com/engmostafamohamed/TourPassProject/commit/a0eedac6faec9d7dd8c0279a2df99b9412c2a157))
* **platform:** seed the prototype's data into the database (TP-89) ([7caf010](https://github.com/engmostafamohamed/TourPassProject/commit/7caf010e84510af3441681ccfa73c084d7506501))
* **platform:** serve the API documentation as a page (TP-439) ([5c511c2](https://github.com/engmostafamohamed/TourPassProject/commit/5c511c261a04a5507d0f0dab71cd868f08869b45))
* **platform:** serve the API documentation as a page (TP-439) ([8d6b305](https://github.com/engmostafamohamed/TourPassProject/commit/8d6b3052da895ad9a95b8dd8b6b166f38a496153))
* **platform:** sessions as rows, the actor on every request, and the guards that read it (TP-95) ([16d2953](https://github.com/engmostafamohamed/TourPassProject/commit/16d29532c7f4a5f2635278ecc9fa97e9b32ebe30))
* **platform:** the contract describes the body it takes, and the check reads it (TP-439) ([c29a5e1](https://github.com/engmostafamohamed/TourPassProject/commit/c29a5e143f710203fd7db7187bd90f0c1aa873aa))
* **platform:** the MVP database schema and its first migration (TP-88) ([660d096](https://github.com/engmostafamohamed/TourPassProject/commit/660d0962ccdc0cca6c5aaba6ccac165cabe71897))
* **pricing:** the price for chosen dates and travellers (TP-36) ([f7a70a6](https://github.com/engmostafamohamed/TourPassProject/commit/f7a70a6beb9cfe9455fefdc555e3b387c855e5e3))
* **pricing:** the price for chosen dates and travellers (TP-36) ([35035b2](https://github.com/engmostafamohamed/TourPassProject/commit/35035b2dcdf28e069969ab4c4b2695aab25285a7))
* **pricing:** the prototype's own prices, written down before we write any (TP-90) ([e84d8e7](https://github.com/engmostafamohamed/TourPassProject/commit/e84d8e7bd225784b06bbb43bd6aa077628794dc2))
* **pricing:** the prototype's own prices, written down before we write any (TP-90) ([8cfb088](https://github.com/engmostafamohamed/TourPassProject/commit/8cfb0880d8676fcf48281cf403c5fcf07b259450))
* **reviews:** reviews and the rating they make (TP-37) ([a603a2a](https://github.com/engmostafamohamed/TourPassProject/commit/a603a2a9ad4b84f67a7e297fa36e372312fd92eb))
* **ui:** the prototype's colours, type and spacing as tokens (TP-426) ([d63dd3c](https://github.com/engmostafamohamed/TourPassProject/commit/d63dd3cf017bc959c2f54e5b1521a950ffcbbaaf))
* **ui:** the prototype's colours, type and spacing as tokens (TP-426) ([26ea28f](https://github.com/engmostafamohamed/TourPassProject/commit/26ea28f942fc401bd9a70a1bab92d06b6dded3f5))
* **website:** the destinations page (TP-441) ([8794ed3](https://github.com/engmostafamohamed/TourPassProject/commit/8794ed340019f24503d9f8e5a66b97e9cf77f218))
* **website:** the home page and the site shell (TP-440) ([c2e34ea](https://github.com/engmostafamohamed/TourPassProject/commit/c2e34ea7788d6faf92129f50c79ba96e198419ac))
* **website:** the home page and the site shell (TP-440) ([ad2f43e](https://github.com/engmostafamohamed/TourPassProject/commit/ad2f43e312d3b384c3a08ad4f06bf69b4fc4e729))


### Fixes

* **api-client:** apiFetch takes (url, init), the shape orval's fetch client calls (TP-37) ([c752ac6](https://github.com/engmostafamohamed/TourPassProject/commit/c752ac607caa59ced3a490280660cd2e0117e388))
* **api-client:** apiFetch takes (url, init), the shape orval's fetch client calls (TP-37) ([33e990a](https://github.com/engmostafamohamed/TourPassProject/commit/33e990a0977dfd7fe4b0d443f073edaf41579a46))
* **api:** turbo must be told which variables the integration tests need (TP-319) ([cebc80c](https://github.com/engmostafamohamed/TourPassProject/commit/cebc80c77b74a48b5140f3ae3b6e9bd3d7ed57bb))
* **infra:** build the five images, which docker-build never once did (TP-84) ([162dc93](https://github.com/engmostafamohamed/TourPassProject/commit/162dc93272e7be04bed0d7052fb5089b067c4aa9))
* **infra:** build the five images, which docker-build never once did (TP-84) ([d945c00](https://github.com/engmostafamohamed/TourPassProject/commit/d945c00d09f59d457a914b61b95cfad77e8cdca6))
* **infra:** the deploy takes its scripts and its images from one commit (TP-85) ([85a216b](https://github.com/engmostafamohamed/TourPassProject/commit/85a216bbf77b41b9349ba56871ff3e523dd65d45))
* **platform:** generate the contracts through turbo, so their inputs exist (TP-96) ([c817500](https://github.com/engmostafamohamed/TourPassProject/commit/c817500868843b8a13f49a68bfff300f90910771))
* **platform:** the session middleware had never read a session (TP-95) ([c9a5cd9](https://github.com/engmostafamohamed/TourPassProject/commit/c9a5cd9c145e5b6522046161f7a45b873f65ef4e))
* **platform:** typecheck after build, because a script reads dist (TP-90) ([dd307d7](https://github.com/engmostafamohamed/TourPassProject/commit/dd307d7b24d537bc09ecfcc744bde04dc5271f6b))
* **platform:** typecheck after build, because a script reads dist (TP-90) ([56cd5ab](https://github.com/engmostafamohamed/TourPassProject/commit/56cd5abff521634d4802aa6b87de033f6a402a9d))
* **seed:** add-ons keep their per-person factor and deals seed seats left (TP-36) ([6901b2c](https://github.com/engmostafamohamed/TourPassProject/commit/6901b2c37ae06ffeaef357f1c7682a883151ca71))
* **website:** the injected queries are value imports again, with the test that proves it (TP-34) ([f12ae6b](https://github.com/engmostafamohamed/TourPassProject/commit/f12ae6b5b79ab079a662f26bcacd39af68325860))


### Refactoring

* **frontend:** one dashboards app, and one place for every config (TP-84) ([18307b6](https://github.com/engmostafamohamed/TourPassProject/commit/18307b61c63133c24f54d980d757fac74930ed6b))
* **platform:** the HTTP setup lives in one place main.ts and a test can share (TP-319) ([66a7f21](https://github.com/engmostafamohamed/TourPassProject/commit/66a7f210886ad529bfa9fc864804dd24b0901235))
