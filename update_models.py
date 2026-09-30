import os
with open('backend/app/models.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('from sqlalchemy import Column, Integer, String, Text, Float, ForeignKey', 'from datetime import datetime\nfrom sqlalchemy import Column, Integer, String, Text, Float, ForeignKey, DateTime, UniqueConstraint')
content = content.replace('projects = relationship("Project", back_populates="student", cascade="all, delete-orphan")', 'projects = relationship("Project", back_populates="student", cascade="all, delete-orphan")\n    saved_internships = relationship("SavedInternship", back_populates="student", cascade="all, delete-orphan")')
content = content.replace('required_skills = Column(Text, nullable=True)', 'required_skills = Column(Text, nullable=True)\n\n    saved_internships = relationship("SavedInternship", back_populates="internship", cascade="all, delete-orphan")')

saved = '''
class SavedInternship(Base):
    __tablename__ = "saved_internships"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint('student_id', 'internship_id', name='uq_saved_internship_student'),)
    student = relationship("Student", back_populates="saved_internships")
    internship = relationship("Internship", back_populates="saved_internships")
'''
content += "\n" + saved
with open('backend/app/models.py', 'w', encoding='utf-8') as f:
    f.write(content)
