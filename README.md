# SKYBASE 스카이베이스

기지를 짓고 전투기로 적 기지를 타격하는 3D 공중전 게임입니다. 설치 없이 브라우저에서 돕니다.

**플레이:** https://jaycestart.github.io/skybase/

## 조작

| 입력 | 동작 |
|---|---|
| 마우스 / 화살표 | 기수 방향 |
| 왼쪽 클릭 | 기관포 |
| 오른쪽 클릭, Space | 미사일 |
| E | 폭탄 |
| Shift, W, S | 부스터, 추력 |
| A, D | 좌우 비틀기 |
| F, Tab, V | 플레어, 표적, 시점 |
| B | 기지 근처에서 착륙 |

터치와 게임패드도 됩니다.

## 개발

`src/` 를 고치고 `node build.mjs` 를 실행하면 `index.html` 한 파일로 합쳐집니다. `tools/shot.mjs` 는 크롬으로 게임을 띄워 장면 사진을 남깁니다.
모델, 지형, 텍스처, 소리는 모두 코드로 만듭니다. 렌더링은 [three.js](https://threejs.org) (MIT, `vendor/three.LICENSE`)를 씁니다.
