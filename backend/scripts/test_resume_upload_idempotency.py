import asyncio
import os
import hashlib
from dotenv import load_dotenv
from app.supabase_client import get_supabase_client
from app.routes.resume import analyze_and_update_resume
from fastapi import UploadFile, HTTPException

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

def create_mock_pdf(text, filename="mock_resume.pdf"):
    pdf_content = f"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n5 0 obj\n<< /Length {len(text) + 50} >>\nstream\nBT\n/F1 12 Tf\n100 700 Td\n({text}) Tj\nET\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
    with open(filename, "wb") as f:
        f.write(pdf_content.encode("utf-8"))
    return pdf_content.encode("utf-8")

async def main():
    print("Testing Resume Upload Idempotency...")
    # Mock dependencies
    supabase = get_supabase_client()
    # Find a test user or just use a fake UUID
    res = supabase.table("students").select("id").limit(1).execute()
    if not res.data:
        print("No student found. Creating a test student...")
        import uuid
        fake_uuid = str(uuid.uuid4())
        try:
            user = supabase.auth.sign_up({
                "email": f"test_{fake_uuid}@example.com",
                "password": "password123"
            })
            student_id = user.user.id
            supabase.table("students").insert({
                "id": student_id,
                "name": "Test Student",
                "email": f"test_{fake_uuid}@example.com",
                "github_username": "testuser",
                "codeforces_handle": "testuser"
            }).execute()
        except Exception as e:
            print("Failed to create test user:", e)
            return
    else:
        student_id = res.data[0]["id"]
    print(f"Using student: {student_id}")

    # Generate test files
    pdf1_bytes = create_mock_pdf("This is a resume with Python and SQL.", "test1.pdf")
    pdf2_bytes = create_mock_pdf("This is a totally different resume with Java.", "test2.pdf")

    # We need a mock UploadFile
    class MockUploadFile:
        def __init__(self, filename, content):
            self.filename = filename
            self.content = content
        async def read(self):
            return self.content

    print("\n--- Test 1: First upload of a new resume ---")
    mock_file1 = MockUploadFile("test1.pdf", pdf1_bytes)
    from unittest.mock import patch
    with patch("app.routes.resume.extract_resume_text", return_value="This is a resume with Python and SQL."):
        res1 = await analyze_and_update_resume(
            student_id=student_id,
            file=mock_file1,
            current_student={"id": student_id},
            supabase=supabase
        )
    print("Result 1:", res1["filename"], "Skills:", res1["detected_skills"])

    print("\n--- Test 2 & 5: Re-upload of identical bytes (Idempotency) ---")
    with patch("app.routes.resume.extract_resume_text", return_value="This is a resume with Python and SQL."):
        res2 = await analyze_and_update_resume(
            student_id=student_id,
            file=mock_file1,
            current_student={"id": student_id},
            supabase=supabase
        )
    print("Result 2:", res2["filename"], "Skills:", res2["detected_skills"])

    print("\n--- Test 3: Upload of a different resume ---")
    mock_file2 = MockUploadFile("test2.pdf", pdf2_bytes)
    with patch("app.routes.resume.extract_resume_text", return_value="This is a totally different resume with Java."):
        res3 = await analyze_and_update_resume(
            student_id=student_id,
            file=mock_file2,
            current_student={"id": student_id},
            supabase=supabase
        )
    print("Result 3:", res3["filename"], "Skills:", res3["detected_skills"])

    print("\n--- Test 4: Storage succeeds, metadata fails (simulated) ---")
    file_hash = hashlib.sha256(pdf1_bytes).hexdigest()
    storage_path = f"{student_id}/{file_hash}.pdf"
    print(f"Simulating by checking if {storage_path} exists... (we know it does from Test 1)")
    # Since metadata is also there, the normal logic skips upload. Let's delete metadata manually to simulate a failure
    supabase.table("resume_metadata").delete().eq("storage_path", storage_path).execute()
    print(f"Deleted metadata for {storage_path}. Storage object still remains.")

    # Retry upload
    with patch("app.routes.resume.extract_resume_text", return_value="This is a resume with Python and SQL."):
        res4 = await analyze_and_update_resume(
            student_id=student_id,
            file=mock_file1,
            current_student={"id": student_id},
            supabase=supabase
        )
    print("Result 4 (Retry):", res4["filename"], "Skills:", res4["detected_skills"])
    print("The code should gracefully skip storage upload and recreate metadata.")

    print("\n--- Test 6: Duplicate constraint conflict handling (simulated) ---")
    file_hash = hashlib.sha256(pdf1_bytes).hexdigest()
    storage_path = f"{student_id}/{file_hash}.pdf"

    # We will patch the first select to return empty (pretend it doesn't exist yet)
    # And we'll patch the insert to raise a constraint error
    class MockExecuteEmpty:
        @property
        def data(self):
            return []

    class MockSelectEq:
        def eq(self, *args, **kwargs):
            return self
        def execute(self):
            return MockExecuteEmpty()

    class MockTable:
        def __init__(self, table_name, original_table):
            self.table_name = table_name
            self.original_table = original_table

        def select(self, *args, **kwargs):
            if self.table_name == "resume_metadata":
                # For the first check, return empty
                # For the fallback check, return real data
                # But to make it simple, let's just let the first check fail using mock,
                # actually it's easier to mock the insert
                pass
            return self.original_table(*args, **kwargs)

    # Let's just patch the main supabase client table method
    original_table = supabase.table
    call_count = {"select": 0}

    def mock_table(table_name):
        tbl = original_table(table_name)
        if table_name == "resume_metadata":
            original_select = tbl.select
            original_insert = tbl.insert

            def hooked_select(*args, **kwargs):
                call_count["select"] += 1
                if call_count["select"] == 1:
                    # First check -> return fake chain that gives empty data
                    return MockSelectEq()
                return original_select(*args, **kwargs)

            def hooked_insert(*args, **kwargs):
                raise Exception("duplicate key value violates unique constraint uq_resume_metadata_student_path (23505)")

            tbl.select = hooked_select
            tbl.insert = hooked_insert
        return tbl

    with patch("app.routes.resume.extract_resume_text", return_value="This is a resume with Python and SQL."):
        with patch.object(supabase, "table", side_effect=mock_table):
            res6 = await analyze_and_update_resume(
                student_id=student_id,
                file=mock_file1,
                current_student={"id": student_id},
                supabase=supabase
            )
    print("Result 6 (Concurrent Duplicate):", res6["filename"], "Skills:", res6["detected_skills"])

    # Cleanup
    print("\nCleaning up test files...")
    if os.path.exists("test1.pdf"): os.remove("test1.pdf")
    if os.path.exists("test2.pdf"): os.remove("test2.pdf")

if __name__ == "__main__":
    asyncio.run(main())
