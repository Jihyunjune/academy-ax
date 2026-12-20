# 학원 AX | TOPLY

**학부모가 수업을 찾는 홈페이지부터 학생이 영어로 답하고 교사가 다음 수업을 준비하는 과정까지** 구현한 영어학원 프로젝트입니다. Talk TOPLY는 개발 중인 영어회화 베타입니다.

## 학생의 한 문장이 다음 수업에 어떻게 쓰일까?

“What snack do you like, and why?”라는 질문에 학생이 “I like green apples.”라고 답했습니다. 좋아하는 간식은 밝혔지만 이유는 아직 알 수 없습니다. 교사는 학생이 쓴 문장과 어떤 힌트를 열어 봤는지를 함께 보고 다음 활동을 정할 수 있습니다. 키보드로 입력한 답은 말하기 숙련도 판정에서 제외됩니다.

<p align="center">
  <img src="docs/speaking-mobile.png" width="36%" alt="학생이 필요할 때 단계별 힌트를 여는 개인 연습 화면">
  &nbsp;&nbsp;
  <img src="docs/daily-mobile.png" width="36%" alt="하루 한 질문에서 하늘의 색을 고르는 예시">
</p>

![가상 학생의 답변과 도움 단계, 다음 연습 목표를 함께 살펴보는 교사 화면](docs/teacher.png)

## 구현 범위

| 화면 | 주요 기능 | 코드 |
| --- | --- | --- |
| 학원 홈페이지 | 과정별 안내, 교습비 필터, FAQ, 상담 화면, 반응형 탐색 | [HTML](public/index.html) · [동작](public/academy/site.js) |
| 내 말하기 연습 | 100개 목표와 200개 상황, 힌트 사용 기록, S0~S4 숙련도 및 간격 복습 | [커리큘럼](public/talk/path/curriculum.json) · [복습 알고리즘](public/talk/path/toply.js) |
| 교사 체험 | 가상 학생별 발화 근거, 관찰 기록 정정, 목표 지정 | [리포트](public/talk/path/teacher.js) |
| 하루 한 질문 | 답변에 따른 질문 생성, 추천 답변, 목표와 발화 근거에 따른 판정 | [세션](engine/daily.py) · [생성](engine/fast_generation.py) · [판정](engine/daily_feedback.py) |

![토플리어학원 홈페이지 첫 화면](docs/academy.png)

### 구현에서 중요하게 본 세 가지

- **학습 기회와 평가 근거를 구분합니다.** 예시를 보고 따라 한 답과 스스로 말한 답의 도움 단계를 기록합니다. [학습 기록](public/talk/path/engine.js)을 다시 계산해 교사의 판정 정정도 반영합니다.
- **대화와 채점의 대기 시간을 분리합니다.** Python 엔진은 다음 질문을 먼저 만들고, 힌트와 최종 피드백을 별도로 처리합니다. 목표 달성과 전체 답변 중 3분의 2 이상이 질문에 맞는지를 함께 확인합니다. 근거가 일치하지 않으면 판정을 보류합니다.
- **음성은 브라우저에서 인식합니다.** [Web Worker](public/talk/recognition.js)에서 Whisper tiny.en과 ONNX Runtime Web을 실행합니다. 이번 공개본은 학생 답변을 학원 서버로 보내지 않습니다.

## 공개 체험판 실행

Python 3으로 저장소 루트에서 실행합니다. 별도 빌드나 API 키가 필요하지 않습니다.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

[홈페이지](http://127.0.0.1:8000/) → [Talk TOPLY · 내 말하기 연습](http://127.0.0.1:8000/talk/path/)에서 가상의 답변을 입력한 뒤 **교사 체험**을 열어 보세요. 기록은 현재 브라우저에 저장됩니다. 마이크 없이 키보드로도 체험할 수 있습니다.

[하루 한 질문](http://127.0.0.1:8000/talk/daily/)에서는 공개용 예시 5개로 첫 질문에 답하고 예시 표현을 비교할 수 있습니다. **실시간 Qwen 생성과 AI 채점은 공개 화면에서 비활성화했습니다.** Python 엔진의 추론에는 별도의 모델 서비스와 연결 설정이 필요합니다. 학원용 인증, 배포 설정, 비공개 수업안, 학생 데이터는 포함하지 않았습니다. 홈페이지의 교습비는 시연용이며 실제 상담을 접수하지 않습니다.

## 재현 가능한 테스트

Node.js 20 이상과 Python 3.10 이상에서 외부 모델 없이 실행합니다.

```sh
node path-test.cjs
python -B engine/test_daily.py
```

| 검사 | 공개본에서 확인한 내용 |
| --- | --- |
| Speaking 100 | 가상 학생 30명의 목표 100개 상태를 10회 검사, 복습 간격 1·3·7·14·30일, 음원 596개 참조 검증 |
| Daily | 세션 소유권, 중복 요청 처리, 도움 요청, 통과·재시도·보류 조건 |

가상 학생 수는 로컬 로직 테스트의 입력 규모입니다. GPU 동시 처리 성능이나 실제 학생의 학습 효과는 이 테스트로 측정하지 않았습니다.

## 자료와 라이선스

홈페이지 하단의 **사진 출처**에서 사진별 작가와 Unsplash 원본 링크를 확인할 수 있습니다. [글꼴](public/academy/assets/font-licenses.txt), [Transformers.js](public/talk/lib/transformers-license.txt), [ONNX Runtime](public/talk/lib/onnx-license.txt), [관련 고지](public/talk/lib/onnx-notices.txt), [Whisper tiny.en ONNX](public/talk/models/onnx-community/whisper-tiny.en/README.md)의 출처와 라이선스를 동봉했습니다. 브라우저 배포용으로 분할한 디코더는 인식 시 다시 조립합니다.
