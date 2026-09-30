import unittest
from fastapi.testclient import TestClient
from app.main import app

class TestApplicationsCrud(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        from app.routes.auth import get_current_student
        from app.models import Student
        from app.database import get_db, Base, engine
        
        # Ensure tables are created
        Base.metadata.create_all(bind=engine)
        
        # Setup mock user and db session
        def override_get_current_student():
            # Mock student with id 9999 for test isolation
            return Student(id=9999, name="CRUD Test Student", email="crud@example.com")
            
        app.dependency_overrides[get_current_student] = override_get_current_student
        
        # We need an internship to apply to
        db_gen = get_db()
        db = next(db_gen)
        from app.models import Internship
        self.test_internship = db.query(Internship).filter(Internship.id == 9999).first()
        if not self.test_internship:
            self.test_internship = Internship(
                id=9999,
                title="Test Internship",
                company="Test Company",
                location="Remote",
                work_mode="Remote",
                stipend=1000,
                duration="3 months",
                description="Test description",
                required_skills='["Python"]'
            )
            db.add(self.test_internship)
            db.commit()
            db.refresh(self.test_internship)
        
        self.internship_id = self.test_internship.id

    def test_crud_flow(self):
        # 1. DELETE to ensure clean state
        self.client.delete(f"/api/applications/{self.internship_id}")
        
        # 2. CREATE
        resp = self.client.post(f"/api/applications/{self.internship_id}")
        self.assertEqual(resp.status_code, 201)
        data = resp.json()
        self.assertEqual(data["status"], "Saved")
        self.assertEqual(data["internship_id"], self.internship_id)
        
        # 3. CREATE Duplicate (should fail)
        resp2 = self.client.post(f"/api/applications/{self.internship_id}")
        self.assertEqual(resp2.status_code, 409)
        
        # 4. GET ALL
        resp = self.client.get("/api/applications/")
        self.assertEqual(resp.status_code, 200)
        apps = resp.json()
        self.assertTrue(len(apps) > 0)
        self.assertEqual(apps[0]["internship_id"], self.internship_id)
        
        # 5. GET ONE
        resp = self.client.get(f"/api/applications/{self.internship_id}")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "Saved")
        
        # 6. UPDATE
        update_data = {
            "status": "Applied",
            "notes": "Applied on website"
        }
        resp = self.client.put(f"/api/applications/{self.internship_id}", json=update_data)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "Applied")
        self.assertEqual(data["notes"], "Applied on website")
        
        # 7. UPDATE Invalid Status
        resp = self.client.put(f"/api/applications/{self.internship_id}", json={"status": "InvalidStatus"})
        self.assertEqual(resp.status_code, 422)
        
        # 8. DELETE
        resp = self.client.delete(f"/api/applications/{self.internship_id}")
        self.assertEqual(resp.status_code, 204)
        
        # 9. GET ONE (should fail)
        resp = self.client.get(f"/api/applications/{self.internship_id}")
        self.assertEqual(resp.status_code, 404)

if __name__ == "__main__":
    unittest.main()
