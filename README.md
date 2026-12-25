# BIH Photo Atlas (가칭) 0.0.1

실제 밤하늘 사진 한 장으로 보는 쌍안경용 사진 성도입니다. 시험 중인 버전입니다.

- 하늘 전체 사진을 드래그로 둘러보고 3°까지 확대
- 7×50, 8×42, 10×50, 15×70 쌍안경의 실제 시야 원 (직접 입력 가능)
- 천체 목록: 화면 주변의 별·성단·성운·은하 2,100여 개, 한글·영어 검색
- 쌍안경 추천 대상 49개, 별자리 선, 야간 적색 화면

## 자료와 출처

| 자료 | 라이선스 | 바꾼 점 |
|---|---|---|
| [전천 사진 noirlab2430b](https://noirlab.edu/public/images/noirlab2430b/): NOIRLab/NSF/AURA/E. Slawik/M. Zamani | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 크기 조정, 조각으로 분할, WebP 변환 (`tiles/`) |
| [Stellarium](https://github.com/Stellarium/stellarium) 별자리 선 (modern_iau) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 좌표로 변환 (`js/data.js`) |
| [HYG Database](https://github.com/astronexus/HYG-Database) 별 | CC BY-SA 4.0 | 밝은 별만 고름 (`js/data.js`) |
| [OpenNGC](https://github.com/mattiaverga/OpenNGC) 성단·성운·은하 | CC BY-SA 4.0 | 대상을 고르고 설명을 새로 씀 (`js/data.js`) |

`js/data.js`는 CC BY-SA 4.0을 따릅니다. 나머지 코드의 라이선스는 아직 정하지 않았습니다.
NOIRLab은 이 프로젝트와 관련이 없으며 보증하지 않습니다.
