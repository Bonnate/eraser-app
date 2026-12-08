> **eraser**: a portable Windows cleanup tool (Electron). Lists the paths in `eraser.config`, previews, then deletes them. Deletion is permanent, so check the preview.

# eraser

`eraser.config` 파일에 적어 둔 경로를 읽어서 파일 또는 폴더 내부 항목을 삭제하는 Windows용 Electron 앱입니다.  
휴대용 실행 파일 기준으로 동작하도록 만든 간단한 정리 도구입니다.

## 주요 기능

- `eraser.exe`와 같은 폴더의 `eraser.config` 읽기
- 삭제 대상 미리 보기
- 파일 삭제
- 폴더 자체는 남기고 내부 항목만 삭제
- 삭제 결과 로그 표시
- 실행 파일, 설정 파일, 프로그램 폴더를 보호하는 기본 안전 장치 포함

## 설정 파일 형식

`eraser.config`는 한 줄에 하나의 경로를 사용합니다.

- 빈 줄은 무시합니다.
- `#`, `;`로 시작하는 줄은 주석으로 처리합니다.
- 상대 경로는 `eraser.exe`가 있는 폴더 기준으로 해석합니다.
- 절대 경로도 사용할 수 있습니다.

예시:

```txt
# 폴더 내부 비우기
.\sample-target

# 개별 파일 삭제
C:\temp\old-log.txt
```

## 동작 규칙

- 파일 경로를 적으면 해당 파일 자체를 삭제합니다.
- 폴더 경로를 적으면 폴더는 유지하고 내부 항목만 삭제합니다.
- 대상이 이미 없으면 건너뜁니다.
- 프로그램 실행 위치, 실행 파일, `eraser.config` 자체를 지울 수 있는 경로는 보호 대상으로 간주하고 건너뜁니다.

## 실행

```powershell
npm install
npm start
```

## 빌드

```powershell
npm install
npm run dist
```

빌드가 끝나면 `dist` 폴더에 아래 파일들이 생성됩니다.

- `eraser-0.1.0-portable.exe`
- `eraser.config`
- `README.md`

## 주의사항

- 이 앱은 실제 파일을 삭제합니다. 테스트할 때는 반드시 샘플 폴더로 먼저 검증하는 편이 안전합니다.
- 공개 저장소 기준으로 `eraser.config`에는 개인 경로나 민감한 경로를 넣지 않는 것을 권장합니다.
