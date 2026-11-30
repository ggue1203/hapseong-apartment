# 합성학 아파트

약품합성학 구조 시험을 폰·아이패드에서 게임처럼 대비하는 웹앱입니다.

- 주소: https://ggue1203.github.io/hapseong-apartment/
- Safari에서 열고 공유 → **홈 화면에 추가**하면 앱처럼 쓸 수 있고, 한 번 열어 두면 오프라인에서도 열립니다.
- 폰은 한 줄 화면, 아이패드 가로는 두 칸 화면(펜슬로 구조 그리기)으로 열립니다.

## 내용

| 동 | 내용 | 문제 |
|---|---|---|
| 💊 약물동 31층 | 약물 162개(31개 장) | 구조 → 약물명(직접 입력) + 타겟·질환(4지선다) |
| 🧪 기초동 5층 | 헤테로사이클·아미노산·핵산·유기화합물 160개 + 펩타이드 4개 | 구조 → 이름(아미노산은 3자리·1자리 코드), 이름 → 구조(아이패드 그리기 / 폰 고르기) |

모의고사: 약물 실전형 A·B형, 장별 3종, 구조암기 예비시험 A·B형.

맞히면 그 세대에 불이 켜지고(한 번), 두 번 연속 맞히면 입주 완료. 틀리면 미납 세대로 남아 [미납 세대 방문]으로 다시 풉니다.

## 개발

```bash
npm ci
npm run dev        # 개발 서버
npx vitest run     # 테스트
npm run build      # 배포용 빌드 (main에 push하면 GitHub Pages로 자동 배포)
```

### 데이터 다시 만들기 (원본 PDF는 저장소에 없음)

```bash
D="/mnt/c/Users/<사용자>/Downloads"
node scripts/render-smiles.mjs data/redrawn.json public/structures/drugs     # 잘린 약물 19개 다시 그리기
node scripts/extract-drugs.mjs "$D/합성학 아파트/약물정리_모바일.pdf"           # 약물 162개
node scripts/extract-drug-exams.mjs "$D/합성학 아파트"                           # 실전형·장별 문항, 띄어쓰기 보정
node scripts/build-basics.mjs                                                    # 기초 구조 164개(scripts/basics-source.mjs)
node scripts/extract-basic-exams.mjs "$D"                                        # 예비시험 A·B형 문항
node scripts/extract-stems.mjs "$D/합성학 아파트/약물_암기가이드.pdf"            # 이름 어미 표
```

검수용: `node scripts/review-sheet.mjs data/basics.json out.png`(그림 모음), `node scripts/screens.mjs <폴더>`(폰·아이패드 캡처, `npx vite preview` 필요).
