# 스트레이트! 스토어 등록 자료

구글 플레이 · 앱 스토어에 낼 글 · 설문 답 · 심사 메모 초안. **아직 콘솔에 올리지 않았다.** 기준일 2026-12-20, 게임 코드 화면 표기 v0.9.0 BETA.

## 목차

| 파일 | 내용 |
|---|---|
| [listing-ko.md](listing-ko.md) | 앱 이름 후보, 구글 짧은 설명 · 자세한 설명 · 출시 노트, 애플 부제 · 키워드 · 프로모션 텍스트 · 설명, 카테고리. 칸마다 스크립트로 센 글자 수 |
| [questionnaires.md](questionnaires.md) | 구글 데이터 보안, 애플 앱 개인정보 보호, 연령 등급(IARC · 애플), 광고, 타깃층, 앱 접근 권한, 애플 4.2 대응, 그 밖의 제출 질문, 구글 프로덕션 액세스 신청 |
| [review-notes.md](review-notes.md) | 구글 「앱 접근 권한」 안내문, 애플 심사 메모, 심사자 혼자 확인하는 방법. 계정 칸은 비워 둠 |
| [images.md](images.md) | 아이콘 · 스크린샷 · 그래픽 이미지(다른 작업자가 정리, 파일은 `images/`) |

## 공통 값

| 항목 | 값 | 메모 |
|---|---|---|
| 개발자 이름(구글 공개 이름) | PIXEL ROOM | 구글은 개인 계정도 공개 개발자 이름을 따로 정한다. 다만 법적 이름도 함께 표시(아래) |
| 판매자 · 개발자 이름(애플) | 대표자 실명 | 개인 계정이라 PIXEL ROOM으로 바꿀 수 없음(아래) |
| 지원 메일 | hello@pixelroom.co.kr | 앱 설정 화면에도 표시됨 |
| 웹사이트 · 지원 URL | https://pixelroom.co.kr | |
| 마케팅 URL(애플, 선택) | https://pixelroom.co.kr/#game-straight | 홈페이지 게임 소개 화면 |
| 개인정보처리방침 | https://pixelroom.co.kr/#legal/straight/privacy | |
| 이용약관 | https://pixelroom.co.kr/#legal/straight/terms | 구글은 칸 없음, 설명 끝에 표기. 애플은 약관 제3조 4항(Apple 표준 EULA 함께 적용)이 있어 기본 EULA를 그대로 둔다 |
| 계정 삭제 | https://pixelroom.co.kr/#legal/straight/delete-account | 구글 데이터 보안 양식의 계정 삭제 URL |
| 저작권(애플) | 2027 픽셀룸(PIXEL ROOM) | |
| 연락처 전화 | 미정 | **사용자 결정**(아래 5번) |
| 카테고리 | 구글 게임 > 카드 / 애플 게임(카드 · 보드) | listing-ko.md 2-3 · 3-5 |
| 포장 · 로그인 | Android TWA(구글 로그인) · iOS Capacitor(구글 + Sign in with Apple) | 점검 문서 9절 |
| 서비스 이용 연령 | 만 14세 이상(첫 로그인 동의) | 구글 타깃층 13세 이상 |

## 계정 종류와 스토어에 공개되는 정보 (2026-12-20 확인)

계정은 대표자 이름의 **개인** 개발자 계정(개인사업자)이다. 점검 문서 9절 6번은 "조직 계정"으로 적혀 있지만, 그 뒤 12-20 결정(`pixelroom/docs/launch-steps-2026-12-20.md` 5절: 구글 · 애플 모두 개인)을 따랐다. 점검 문서 9절은 메인 작업에서 고쳐야 한다.

애플(개인):
- 애플 등록 안내: 개인 · 개인사업자는 개인으로 등록하고, **개인 법적 이름이 앱 스토어의 판매자 이름으로 표시된다**. 조직 이름은 법인만 쓸 수 있다(상호 · DBA 불가). → 스토어에는 PIXEL ROOM이 아니라 **대표자 실명**이 판매자로 보인다. PIXEL ROOM은 저작권 칸 · 설명 · 지원 페이지에서만 드러난다.
- 한국 규정 정보: 한국에 있는 개인 개발자는 **이메일과 사업자등록번호**가 제품 페이지에 표시된다(유료 앱 계약을 맺으면 한국 세금 양식의 번호가 자동 표시, 아니면 직접 입력).

구글(개인):
- 구글 안내: 개인 계정은 **법적 이름과 국가**를 표시하고, **구글 플레이에서 수익을 올리면 전체 주소를 표시한다**. 앱 내 구매가 수익 창출에 해당하므로 **결제 켜고 낼 때는 주소가 공개된다**. **첫 출시부터 충전을 넣으므로(2026-12-26) 주소가 공개된다.** 주소는 홈페이지에 이미 올라간 사업장 주소로 맞추는 것을 권장(집 주소라면 사업장 주소로 바꿔 둘 것).
- 판매자(trader) 상태: EU · 영국에 배포하면 판매자 신고에 따라 전화번호 · 주소가 공개된다. 언론 보도로는 2027-03-01부터 판매자 정보가 전 세계에 표시될 예정이다(구글 공식 안내로 날짜는 **확인 필요**). → 출시 국가 결정(아래 4번)과 묶인다.
- 2023-11-13 이후 만든 개인 계정은 **비공개 테스트 12명 이상 · 14일 연속**을 마쳐야 프로덕션 출시를 신청할 수 있다. 신청 설문 초안은 questionnaires.md 9절.

## 사용자가 정할 것

| # | 정할 것 | 자료 위치 | 메모 |
|---|---|---|---|
| 1 | **앱 이름 최종안** | listing-ko.md 1절 | 후보 3개, 추천 "스트레이트! 카드 대전". 바꾸면 애플 키워드 겹침 다시 확인 |
| 2 | **영어판을 낼지** | — | 영어 스토어 글 · 영어 스크린샷 · 영어 심사 메모 · 정책 영문판까지 같이 정해야 함. 이번 자료는 한국어만 |
| 3 | ~~첫 출시에 앱 내 구매를 넣을지~~ | 전 파일의 「결제 켜고」 답 | **결정(2026-12-26): 넣고 낸다**(12-25의 "빼고"를 뒤집음). 코드는 완료, 켜는 차례는 `docs/2026-12-26-coin-charging.md` |
| 4 | 출시 국가(한국만 / 그 밖의 나라) | questionnaires.md 3-1 | **브라질 · 벨기에는 처음엔 뺀다**(2026-12-29 사용자 결정, 랜덤 상자 때문). 유럽은 랜덤 상자 때문에 등급이 크게 오른다. EU · 영국을 넣으면 판매자 상태와 연락처 공개. 영어판(2번)과 같이 정함 |
| 5 | 공개 전화번호 | listing-ko.md 3-7 | 구글 연락처(선택), 애플 지원 URL(실제 연락처로 이어져야 함), 홈페이지 사업자 정보(지금 전화 칸 비어 있음 — 통신판매업자 표시 항목이라 **확인 필요**) |
| 6 | 애플 연령 등급 — 콘테스트 답, 13+로 올릴지 | questionnaires.md 3-2 | 추천: 콘테스트 "드묾"(루트박스가 있어 9+). 서비스 연령(만 14세)에 맞추려면 13+로 수동 상향 가능 |
| 7 | 애플 4.2 위험을 줄일 네이티브 기능 | questionnaires.md 7-3 | 햅틱 · 푸시 · Game Center · 공유 창 등. 정하지 않았음(게스트 혼자하기는 12-25 넣음) |
| 8 | ~~게스트 혼자하기(로그인 없이 AI 대전)~~ | questionnaires.md 6 | **결정 · 구현 끝(2026-12-25)** — 애플 5.1.1(v) 대비 |
| 9 | 닉네임 금칙어 검사 | questionnaires.md 3-3 | 애플 1.2 "걸러내기" 보완 |
| 10 | 「v0.9.0 BETA」 표기 정리 | review-notes.md 0절 | 애플 2.2. 점검 문서 11절 13번과 같은 결정 |
| 11 | 심사 메모 영어 번역본 | review-notes.md | 애플 심사는 영어가 가장 안전 |
| 12 | Sign in with Apple 켜는 시점 | review-notes.md 0절 | iOS 제출 전 필수(4.8). 방침 개정 게시가 먼저 |
| 13 | 첫해 예상 설치 수 | questionnaires.md 9절 | 구글 프로덕션 액세스 신청 질문. 공개되지 않음 |
| 14 | 구글 태그 · 애플 보조 카테고리 | listing-ko.md 2-3 · 3-5 | 후보만 적음 |

## 제출 전에 끝나 있어야 하는 것

이 자료의 답은 아래가 끝났다고 보고 썼다.

1. **정책 개정 게시**(pixelroom 홈페이지 쪽): 앱 안 즉시 삭제 · 남기는 기록 · 동의 기록 · 만 14세 확인은 **2026-12-20 게시 완료**. 남은 것은 Apple 로그인 항목(켜기 전)과 충전 문장(제출 전 필수) — questionnaires.md 0-1 표 5 · 7번.
2. 정책 주소의 `#` 해시 주소 → 경로 주소 마련(점검 문서 7절). 그 전까지는 해시 주소로 넣되 심사 도구가 읽는지 확인.
3. iOS: Sign in with Apple 켬, 계정 삭제 때 Apple 토큰 취소, 한국 개발자용 Sign in with Apple 서버 알림 주소 — review-notes.md 0절 · questionnaires.md 8절. 뒤의 두 가지는 서버가 필요할 수 있다.
4. 심사용 구글 계정 2개(동의 · 닉네임 미리 설정) — review-notes.md 0절.
5. 앱 빌드에서 웹 흔적 숨기기: 인앱 브라우저 안내 · 「다른 브라우저로 열기」, BETA 표기 — questionnaires.md 7-1.
6. **코인 충전 켜기**: 유료 앱 계약 · 결제 프로필, 상품 6종 등록, 결제 서버 배포, 테스트 구매 — `docs/2026-12-26-coin-charging.md`.
7. TWA 빌드 매니페스트에 광고 ID 권한이 없는지 확인.

## 확인 필요로 남긴 것

| 항목 | 위치 | 이유 |
|---|---|---|
| 애플 키워드를 바이트로 세는지 글자로 세는지 | listing-ko.md 3-2 | 애플 도움말은 100바이트. 콘솔에 넣어 보면 확인됨. 100바이트 안 기본판을 먼저 둠 |
| 구글 태그의 실제 이름 | listing-ko.md 2-3 | 콘솔 안에서만 보임 |
| 지원 URL의 연락처(전화) | listing-ko.md 3-7 | 홈페이지 전화 칸이 비어 있음 |
| App Check를 기기 ID로 신고할 범위 | questionnaires.md 1-2 · 2 | 구글 · 애플 공식 안내 없음. iOS App Check 공급자 미정 |
| 애플 연령 확인 · 콘테스트 · 폭탄 카드 답 | questionnaires.md 3-2 | 자기 확인 체크를 연령 확인으로 볼지, 챌린지 빈도, 💣 그림을 무기로 볼지 |
| "어린이의 관심을 끌 수 있음" 답 | questionnaires.md 5 | 동물 이모티콘 캐릭터 · 밝은 색. 그림과 함께 판단 |
| 애플 콘텐츠 권한 답 | questionnaires.md 8 | 글꼴(OFL)만으로 제3자 콘텐츠로 볼지 |
| 애플 가격 단계에 코인 가격과 같은 금액이 있는지 | questionnaires.md 8 | 상품 등록 때 확인 |
| Capacitor가 게임 파일을 앱 안에 넣는지 | questionnaires.md 7-1 | 원격 주소를 띄우면 4.2 위험 커짐 |
| Apple 토큰 취소 방법 | review-notes.md 0절 | 지금 코드에 없음 |
| 구글 「앱 접근 권한」 안내 칸 한도 | review-notes.md 1절 | 콘솔에서 확인. 지금 글 250자 |
| 심사 계정의 새 기기 로그인 확인 | review-notes.md 0절 | 구글 계정마다 다름 |
| 다른 계정끼리 빠른 매칭 | review-notes.md 3절 | 실사용 확인 전(`docs/next-session.md`) |
| 구글 판매자 정보 전 세계 공개 날짜(2027-03-01) | 이 문서 | 언론 보도 기준 |
| 게임 전용 도메인으로 옮길 때 호스팅 위탁 문구 | questionnaires.md 0-1 | 호스팅이 바뀌면 방침 7절 수정 |

## 출처

- 애플 등록(개인 · 조직, 판매자 이름): https://developer.apple.com/programs/enroll/
- 애플 한국 규정 정보: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-korea-compliance-information
- 애플 앱 정보 · 버전 정보 칸 한도(이름 · 부제 30자, 키워드 100바이트, 프로모션 170자, 설명 4000자): https://developer.apple.com/help/app-store-connect/reference/app-information/app-information , https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information
- 구글 계정 생성 필요 정보 · 공개되는 개발자 정보: https://support.google.com/googleplay/android-developer/answer/13628312
- 구글 개인 계정 테스트 요건: https://support.google.com/googleplay/android-developer/answer/14151465
- 구글 판매자 정보 전 세계 공개 보도(2026-11-27): https://9to5google.com/2026/11/27/android-app-developers-will-have-to-publicly-post-address-phone-number-in-2027/
- 그 밖의 설문 · 심사 출처: questionnaires.md 끝
