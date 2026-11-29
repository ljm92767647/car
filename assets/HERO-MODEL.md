# 시작 화면 3D 히어로

- 모델: `assets/hero-911.glb` — (FREE) Porsche 911 Carrera 4S by Karol Miklas (Sketchfab)
- 라이선스: **CC BY-SA 4.0** — 저작자 표시 필수, 2차 저작물도 동일 라이선스.
  사이트 하단의 작은 크레딧 줄(`.entry-credit`)이 이 조건을 충족합니다. 지우면 안 됩니다.
  전문: `assets/hero-911-license.txt`
- 차체 색: `hero3d.js`의 `BODY_COLOR`(#b9bec6, 내 911 터보 S 사진에서 뽑은 실버)로
  머티리얼 이름이 `paint`인 부분을 덮어씁니다. 다른 색으로 바꾸려면 이 값만 수정.
- 모델을 교체하려면 같은 경로에 .glb를 넣고 `hero3d.js`의 `MODEL` 경로와
  머티리얼 이름 조건만 확인하면 됩니다. Draco 압축본도 읽습니다.
- 용량 21MB. 로딩 전까지는 기존 PNG가 보이고, 다 받아지면 3D로 교체됩니다.
