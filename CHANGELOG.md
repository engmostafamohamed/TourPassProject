# Changelog

## 1.0.0 (2026-12-11)


### Features

* **customers:** a customer gets a password, at the end of booking (D38) ([45ee063](https://github.com/engmostafamohamed/TourPassProject/commit/45ee0633bb77bc163f01c22e7d0e884f1d3a5914))
* **iam:** the permission catalogue and the guard that enforces it (TP-104) ([1bfbe23](https://github.com/engmostafamohamed/TourPassProject/commit/1bfbe23440c26af13cb4718461913c85948306bc))
* **infra:** create the backend and frontend workspaces (TP-82) ([db37235](https://github.com/engmostafamohamed/TourPassProject/commit/db37235009af80865b3e4c8d74f2944da8b11af5))
* **infra:** create the backend and frontend workspaces (TP-82) ([47709f3](https://github.com/engmostafamohamed/TourPassProject/commit/47709f39ece9a7b25e40c2346d90740b3d0ccdfa))
* **infra:** run the whole product on Docker from one command (TP-84) ([02bce7d](https://github.com/engmostafamohamed/TourPassProject/commit/02bce7d9773079ce7d9d31b3d01484ee938cc281))
* **infra:** run the whole product on Docker from one command (TP-84) ([76c404e](https://github.com/engmostafamohamed/TourPassProject/commit/76c404e2ead65bf76c75b0fb4e47cef57310e70e))
* **platform:** config validation, one error shape, and request ids (TP-91) ([c2ae8b6](https://github.com/engmostafamohamed/TourPassProject/commit/c2ae8b6e9a2c31d46852502b955b91fcd6a2d287))
* **platform:** enforce the module and feature boundaries (TP-86) ([c804dd5](https://github.com/engmostafamohamed/TourPassProject/commit/c804dd5042916ac4f0918f73a62c249d11ad0cae))
* **platform:** enforce the module and feature boundaries (TP-86) ([4141276](https://github.com/engmostafamohamed/TourPassProject/commit/41412760874c66ee3992d28e7e7623daa067d569))
* **platform:** JSON logs that drop secrets, Sentry that waits, and /health (TP-94) ([49fd6f9](https://github.com/engmostafamohamed/TourPassProject/commit/49fd6f9807f7be0433810227a986eb2bef988c44))
* **platform:** JSON logs that drop secrets, Sentry that waits, and /health (TP-94) ([b09251a](https://github.com/engmostafamohamed/TourPassProject/commit/b09251a896ea5ca723dc3dea012f8d249617516b))
* **platform:** one OpenAPI contract per portal, and a generated client for each (TP-96) ([e507c6c](https://github.com/engmostafamohamed/TourPassProject/commit/e507c6c96da409afbc05c6dcbd50ed572a1fa76e))
* **platform:** one OpenAPI contract per portal, and a generated client for each (TP-96) ([a0eedac](https://github.com/engmostafamohamed/TourPassProject/commit/a0eedac6faec9d7dd8c0279a2df99b9412c2a157))
* **platform:** seed the prototype's data into the database (TP-89) ([7caf010](https://github.com/engmostafamohamed/TourPassProject/commit/7caf010e84510af3441681ccfa73c084d7506501))
* **platform:** sessions as rows, the actor on every request, and the guards that read it (TP-95) ([16d2953](https://github.com/engmostafamohamed/TourPassProject/commit/16d29532c7f4a5f2635278ecc9fa97e9b32ebe30))
* **platform:** the MVP database schema and its first migration (TP-88) ([660d096](https://github.com/engmostafamohamed/TourPassProject/commit/660d0962ccdc0cca6c5aaba6ccac165cabe71897))
* **pricing:** the prototype's own prices, written down before we write any (TP-90) ([e84d8e7](https://github.com/engmostafamohamed/TourPassProject/commit/e84d8e7bd225784b06bbb43bd6aa077628794dc2))
* **pricing:** the prototype's own prices, written down before we write any (TP-90) ([8cfb088](https://github.com/engmostafamohamed/TourPassProject/commit/8cfb0880d8676fcf48281cf403c5fcf07b259450))


### Fixes

* **infra:** build the five images, which docker-build never once did (TP-84) ([162dc93](https://github.com/engmostafamohamed/TourPassProject/commit/162dc93272e7be04bed0d7052fb5089b067c4aa9))
* **infra:** build the five images, which docker-build never once did (TP-84) ([d945c00](https://github.com/engmostafamohamed/TourPassProject/commit/d945c00d09f59d457a914b61b95cfad77e8cdca6))
* **platform:** generate the contracts through turbo, so their inputs exist (TP-96) ([c817500](https://github.com/engmostafamohamed/TourPassProject/commit/c817500868843b8a13f49a68bfff300f90910771))
* **platform:** typecheck after build, because a script reads dist (TP-90) ([dd307d7](https://github.com/engmostafamohamed/TourPassProject/commit/dd307d7b24d537bc09ecfcc744bde04dc5271f6b))
* **platform:** typecheck after build, because a script reads dist (TP-90) ([56cd5ab](https://github.com/engmostafamohamed/TourPassProject/commit/56cd5abff521634d4802aa6b87de033f6a402a9d))


### Refactoring

* **frontend:** one dashboards app, and one place for every config (TP-84) ([18307b6](https://github.com/engmostafamohamed/TourPassProject/commit/18307b61c63133c24f54d980d757fac74930ed6b))
