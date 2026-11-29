"""KICE 임용시험 기출문제 크롤러 - 지리 + 공통사회"""
import re
import os
import time
import urllib.request
import urllib.parse
from html.parser import HTMLParser

BASE_URL = "https://www.kice.re.kr"
BOARD_ID = "1500212"
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "kice_pdfs")


class BoardListParser(HTMLParser):
    """게시판 목록에서 goView() 호출의 boardSeq 추출"""
    def __init__(self):
        super().__init__()
        self.board_seqs = []

    def handle_data(self, data):
        pass

    def handle_starttag(self, tag, attrs):
        for name, val in attrs:
            if name == "onclick" and val and "goView" in val:
                # goView('1500212','5099446','0', ...)
                m = re.findall(r"'(\d+)'", val)
                if len(m) >= 2:
                    self.board_seqs.append(m[1])  # 두 번째가 boardSeq


class PostDetailParser(HTMLParser):
    """게시물 상세페이지에서 fn_fileDown 호출의 fileSeq 추출"""
    def __init__(self):
        super().__init__()
        self.file_seqs = []
        self.file_names = []
        self._in_file_link = False
        self._current_text = ""

    def handle_starttag(self, tag, attrs):
        for name, val in attrs:
            if name == "onclick" and val and "fn_fileDown" in val:
                m = re.search(r"fn_fileDown\('([^']+)'\)", val)
                if m:
                    self.file_seqs.append(m.group(1))
                    self._in_file_link = True
                    self._current_text = ""

    def handle_data(self, data):
        if self._in_file_link:
            self._current_text += data.strip()

    def handle_endtag(self, tag):
        if self._in_file_link and tag == "a":
            self._in_file_link = False
            if self._current_text:
                self.file_names.append(self._current_text.strip())


def fetch(url):
    """URL에서 HTML 가져오기"""
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


def download_file(file_seq, out_path):
    """fileSeq로 POST 요청하여 파일 다운로드"""
    data = urllib.parse.urlencode({"fileSeq": file_seq}).encode()
    req = urllib.request.Request(
        f"{BASE_URL}/boardCnts/fileDown.do",
        data=data,
        headers={"User-Agent": "Mozilla/5.0"},
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        content = resp.read()
        # PDF 확인
        if len(content) < 100 or not content[:5].startswith(b"%PDF"):
            print(f"    [WARN] Not a PDF ({len(content)} bytes), skipping")
            return False
        with open(out_path, "wb") as f:
            f.write(content)
        return True


def get_board_seqs(search_term):
    """검색어로 게시판 전체 페이지를 돌며 boardSeq 목록 수집"""
    encoded = urllib.parse.quote(search_term)
    all_seqs = []
    for page in range(1, 10):
        url = (f"{BASE_URL}/boardCnts/list.do?type=default&page={page}"
               f"&searchStr={encoded}&m=030306&boardID={BOARD_ID}&s=kice")
        html = fetch(url)
        parser = BoardListParser()
        parser.feed(html)
        if not parser.board_seqs:
            break
        all_seqs.extend(parser.board_seqs)
        time.sleep(0.5)
    # 중복 제거 (순서 유지)
    seen = set()
    unique = []
    for s in all_seqs:
        if s not in seen:
            seen.add(s)
            unique.append(s)
    return unique


def get_files_from_post(board_seq):
    """게시물 상세페이지에서 파일 정보 추출"""
    url = (f"{BASE_URL}/boardCnts/view.do?boardID={BOARD_ID}"
           f"&boardSeq={board_seq}&lev=0&m=030306&searchType=S"
           f"&statusYN=Y&page=1&s=kice")
    html = fetch(url)

    # 게시물 제목에서 연도 추출 시도
    title_match = re.search(r"<h3[^>]*class=['\"]view_tit['\"][^>]*>(.*?)</h3>", html, re.DOTALL)
    title = title_match.group(1).strip() if title_match else ""
    title = re.sub(r"<[^>]+>", "", title).strip()

    parser = PostDetailParser()
    parser.feed(html)

    files = []
    for i, fseq in enumerate(parser.file_seqs):
        fname = parser.file_names[i] if i < len(parser.file_names) else f"file_{i+1}.pdf"
        # 파일명 정리
        fname = fname.strip()
        if not fname.lower().endswith(".pdf"):
            fname += ".pdf"
        files.append({"seq": fseq, "name": fname, "title": title})

    return files


def main():
    searches = [
        ("지리", "%EC%A7%80%EB%A6%AC"),
        ("공통사회", "%EA%B3%B5%ED%86%B5%EC%82%AC%ED%9A%8C"),
    ]

    for category, encoded in searches:
        cat_dir = os.path.join(OUT_DIR, category)
        os.makedirs(cat_dir, exist_ok=True)

        print(f"\n{'='*50}")
        print(f"[{category}] 게시물 목록 수집 중...")
        seqs = get_board_seqs(category)
        print(f"  → {len(seqs)}개 게시물 발견")

        for idx, seq in enumerate(seqs):
            print(f"\n[{category} {idx+1}/{len(seqs)}] boardSeq={seq}")
            try:
                files = get_files_from_post(seq)
                if not files:
                    print("  (첨부파일 없음)")
                    continue

                for f in files:
                    fname = f["name"]
                    # 정답표는 건너뛰기
                    if "정답" in fname:
                        print(f"  [SKIP] {fname} (정답표)")
                        continue

                    out_path = os.path.join(cat_dir, fname)
                    if os.path.exists(out_path):
                        print(f"  [SKIP] {fname} (이미 존재)")
                        continue

                    print(f"  [DOWN] {fname}")
                    ok = download_file(f["seq"], out_path)
                    if ok:
                        size_kb = os.path.getsize(out_path) / 1024
                        print(f"         → {size_kb:.0f} KB")
                    time.sleep(0.3)

            except Exception as e:
                print(f"  [ERROR] {e}")
            time.sleep(0.5)

    # 결과 요약
    print(f"\n{'='*50}")
    print("=== 다운로드 완료 ===")
    for category, _ in searches:
        cat_dir = os.path.join(OUT_DIR, category)
        files = [f for f in os.listdir(cat_dir) if f.endswith(".pdf")] if os.path.exists(cat_dir) else []
        print(f"  {category}: {len(files)}개 파일")
        for f in sorted(files):
            print(f"    - {f}")


# 1차 객관식 정답표 (2026-11-29 게시판에서 확인한 게시물)
ANSWER_POSTS = {2009: "2114415", 2010: "2114186", 2011: "2114208", 2012: "2114317", 2013: "2127631"}
ORGANIZED_DIR = os.path.join(os.path.dirname(__file__), "..", "kice_organized")


def download_answers():
    """정답표 첨부만 kice_organized/{학년도}/지리/정답표.pdf 로 받는다."""
    for year, seq in ANSWER_POSTS.items():
        files = [f for f in get_files_from_post(seq) if "정답" in f["name"]]
        time.sleep(0.5)
        if not files:
            print(f"{year}: 정답표 첨부를 찾지 못했어요")
            continue
        out = os.path.join(ORGANIZED_DIR, str(year), "지리", "정답표.pdf")
        ok = download_file(files[0]["seq"], out)
        print(f"{year}: {files[0]['name']} -> {'받음 ' + str(os.path.getsize(out)) + 'B' if ok else '실패'}")
        time.sleep(0.5)


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    if "--answers" in sys.argv:
        download_answers()
    else:
        main()
