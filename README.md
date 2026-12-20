# 학원 AX | TOPLY

학부모가 영어 수업을 찾아보는 홈페이지와 학생이 말하기를 연습하는 **Talk TOPLY**의 공개 체험판입니다. 홈페이지에서 **Talk TOPLY AI BETA**를 누르면 3D Mia·Noah와 함께하는 **하루 한 질문**이 열립니다.

<p align="center">
  <img src="public/talk/daily/talk-logo-1.svg" width="336" alt="Talk TOPLY AI BETA">
</p>

## 하루 한 질문 체험하기

<p align="center">
  <img src="docs/daily-start.png" width="36%" alt="청록색 모자를 쓴 3D Mia와 학습일 선택 화면">
  &nbsp;&nbsp;
  <img src="docs/daily-mobile.png" width="36%" alt="3D Noah가 하늘의 색을 묻고 세 가지 예시 표현을 보여 주는 화면">
</p>

Python 3으로 저장소 루트에서 아래 명령을 실행합니다. 별도 빌드나 API 키가 필요하지 않습니다.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

1. [홈페이지](http://127.0.0.1:8000/)의 FAQ 옆 로고를 누르거나 [하루 한 질문](http://127.0.0.1:8000/talk/daily/)을 직접 엽니다.
2. Mia 또는 Noah를 고르고 Day 1~5 중 하나를 선택한 뒤 **대화 시작**을 누릅니다. 공개 예시는 초등 3~4학년 E 레벨입니다.
3. 질문을 읽고 가상의 답변을 입력합니다. 마이크를 허용하면 브라우저에서 영어 음성을 인식합니다. 인식한 문장을 고친 뒤 **답변 확인**을 누를 수 있습니다.
4. 내 답변과 예시 표현 세 개를 비교합니다. **같은 문제 다시 연습**으로 재도전하거나 왼쪽 위 로고를 눌러 시작 화면으로 돌아갑니다.

**공개 체험판에서는 실제 AI 채점이나 실시간 꼬리 질문 생성이 실행되지 않습니다.** [예시 5개](public/talk/daily/cards.json)를 이용해 첫 질문과 답변 한 번을 체험합니다. 입력 문장과 녹음은 학원 서버로 전송하지 않습니다. 마이크 없이 키보드로도 체험할 수 있고, 다시 듣기는 기기에 설치된 영어 음성을 사용합니다.

## 화면과 코드

| 구성 | 동작과 주요 파일 |
| --- | --- |
| 홈페이지 | [학원 안내](public/index.html)와 [반응형 메뉴](public/academy/site.js). 상단과 하단 로고에 같은 슬로건 *Speak TOPLY. Rise TOPLY.*를 적용했습니다. 교습비는 시연용이며 실제 상담을 접수하지 않습니다. |
| Talk TOPLY | [1안 로고](public/talk/daily/talk-logo-1.svg)와 [탭 아이콘](public/talk/daily/talk-icon-1.svg)을 사용합니다. 기존 `/talk/`와 `/talk/path/` 주소도 `/talk/daily/`로 이동합니다. |
| 3D 캐릭터 | [렌더러](public/talk/daily/toply-town-b3d3a3619123.js)가 선택된 한 명을 캔버스에 그립니다. 기존 입 모양과 재생·녹음 상태를 읽고, 렌더러가 로드되지 않으면 [기본 SVG](public/talk/path/friend.js)를 표시합니다. |
| 수업 화면 | [답변과 복습 처리](public/talk/daily/daily.js), [브라우저 음성 인식](public/talk/recognition.js). Whisper tiny.en과 ONNX Runtime Web을 사용합니다. |
| 실시간 수업 엔진 | [세션](engine/daily.py), [질문 생성](engine/fast_generation.py), [피드백](engine/daily_feedback.py). 별도의 모델 서비스가 필요합니다. 인증, 중계 서버 설정, 비공개 교재와 학생 데이터는 포함하지 않습니다. |

![토플리어학원 홈페이지에서 FAQ 옆 Talk TOPLY를 선택하는 화면](docs/academy.png)

## 별도 실습 자료 · 개인별 연습과 교사 체험

기존 [개인별 연습](http://127.0.0.1:8000/talk/path/practice.html)은 수업 메뉴와 분리해 보존했습니다. 가상 학생으로 답변한 뒤 **교사 체험**을 열어 어떤 도움을 받았는지 확인할 수 있습니다. 학습 기록은 현재 브라우저에 저장됩니다.

예를 들어 “What snack do you like, and why?”에 “I like green apples.”라고 답한 학생은 좋아하는 간식을 밝혔지만 이유는 설명하지 않았습니다. 교사는 [학습 기록](public/talk/path/engine.js)과 [교사 리포트](public/talk/path/teacher.js)를 보고 다음 목표를 정할 수 있습니다. 이 실습의 [커리큘럼](public/talk/path/curriculum.json)은 목표 100개와 상황 200개로 구성됩니다. [복습 알고리즘](public/talk/path/toply.js)은 예시를 따라 한 답과 스스로 말한 답을 구분하며 키보드 입력은 말하기 숙련도 판정에서 제외합니다.

<details>
<summary>개인별 연습 및 교사 화면 보기</summary>

<img src="docs/speaking-mobile.png" width="320" alt="단계별 힌트를 여는 개인 연습 화면">

![가상 학생의 답변과 도움 단계, 다음 연습 목표를 함께 보는 교사 화면](docs/teacher.png)

</details>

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

3D 캐릭터의 메시 생성에 사용한 Three.js의 MIT 라이선스 고지는 [렌더러 파일](public/talk/daily/toply-town-b3d3a3619123.js) 첫머리에 있습니다.

홈페이지 하단의 **사진 출처**에서 사진별 작가와 Unsplash 원본 링크를 확인할 수 있습니다. [글꼴](public/academy/assets/font-licenses.txt), [Transformers.js](public/talk/lib/transformers-license.txt), [ONNX Runtime](public/talk/lib/onnx-license.txt), [관련 고지](public/talk/lib/onnx-notices.txt), [Whisper tiny.en ONNX](public/talk/models/onnx-community/whisper-tiny.en/README.md)의 출처와 라이선스를 동봉했습니다. 브라우저 배포용으로 분할한 디코더는 인식 시 다시 조립합니다.
