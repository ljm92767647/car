# 시작 화면 3D 히어로 교체 방법

`assets/hero-car.glb` 파일 하나만 바꾸면 됩니다.

- 현재 파일: three.js 예제의 차량 모델(임시). 포르쉐 911 모델을 구하면 교체 예정.
- 권장 출처: Sketchfab에서 CC 라이선스로 공개된 911 모델
  (예: Lionsharp Studios의 무료 Porsche 911 — CC BY-SA, 1975 930 Turbo — CC BY)
- 형식: glTF Binary(.glb). Draco 압축본도 그대로 읽습니다.
- 차체 색은 `hero3d.js`의 `BODY_COLOR`(현재 #b9bec6, 내 911 터보 S의 실버)로 덮어씁니다.
  모델의 차체 머티리얼 이름에 body / paint / carpaint 중 하나가 들어 있으면 자동 적용됩니다.
