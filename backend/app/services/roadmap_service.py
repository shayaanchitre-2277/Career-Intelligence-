"""
Career Roadmap Service
======================
Generates a personalized learning roadmap based on a student's actual skill gaps.
"""
from typing import List
from app.services.skill_gap_service import calculate_skill_gaps

# Predefined learning content for common skills
SKILL_CONTENT_MAPPING = {
    "python": {
        "learning_objective": "Master the fundamentals of Python programming for data and backend engineering.",
        "tasks": [
            "Learn syntax and basic data structures (lists, dicts, sets)",
            "Master functions, modules, and file handling",
            "Understand object-oriented programming in Python",
            "Complete practical Python coding exercises"
        ],
        "estimated_days": 7,
        "project_task": "Build a CLI application that processes and analyzes a text file."
    },
    "sql": {
        "learning_objective": "Learn to query, manipulate, and manage relational databases using SQL.",
        "tasks": [
            "Learn basic SELECT, WHERE, and filtering",
            "Master JOIN operations (INNER, LEFT, RIGHT)",
            "Practice aggregation (GROUP BY, HAVING)",
            "Understand subqueries and CTEs",
            "Complete interactive SQL practice problems"
        ],
        "estimated_days": 5,
        "project_task": "Design a relational schema for a mock store and write complex reporting queries."
    },
    "machine learning": {
        "learning_objective": "Understand the core concepts of supervised and unsupervised machine learning.",
        "tasks": [
            "Learn data preprocessing techniques",
            "Study supervised learning algorithms (Linear, Logistic, Trees)",
            "Understand model evaluation metrics",
            "Learn classification and regression implementations",
            "Complete a small ML prediction project"
        ],
        "estimated_days": 10,
        "project_task": "Train a model to predict housing prices using a public dataset."
    },
    "pandas": {
        "learning_objective": "Master data manipulation and analysis using the Pandas library.",
        "tasks": [
            "Learn DataFrames and Series structures",
            "Practice filtering, selecting, and sorting data",
            "Master grouping and aggregating data",
            "Learn to handle missing values and merge datasets",
            "Complete a data analysis task"
        ],
        "estimated_days": 4,
        "project_task": "Perform exploratory data analysis (EDA) on a messy CSV dataset."
    },
    "scikit-learn": {
        "learning_objective": "Learn the fundamentals of building and evaluating machine learning models with Scikit-learn.",
        "tasks": [
            "Learn preprocessing and feature scaling",
            "Practice train-test split methodologies",
            "Learn classification and regression model usage",
            "Practice model evaluation and cross-validation"
        ],
        "estimated_days": 5,
        "project_task": "Build a small ML classification project using Scikit-learn."
    },
    "fastapi": {
        "learning_objective": "Learn to build fast, modern REST APIs with Python and FastAPI.",
        "tasks": [
            "Learn route definitions and path parameters",
            "Master request and response handling",
            "Understand Pydantic models for validation",
            "Build a basic CRUD API",
            "Connect an ML model to an API endpoint"
        ],
        "estimated_days": 5,
        "project_task": "Create a REST API that serves predictions from a pre-trained ML model."
    },
    "rest apis": {
        "learning_objective": "Understand the principles of RESTful architecture and API design.",
        "tasks": [
            "Learn HTTP methods (GET, POST, PUT, DELETE)",
            "Understand endpoints and resource naming",
            "Master request/response payloads and JSON format",
            "Learn API testing using Postman or cURL"
        ],
        "estimated_days": 3,
        "project_task": "Design and document a REST API specification for a mock e-commerce app."
    },
    "data visualization": {
        "learning_objective": "Learn to communicate insights effectively through data visualization.",
        "tasks": [
            "Learn Matplotlib and Seaborn basics",
            "Create line, bar, and scatter charts",
            "Visualize data distributions and histograms",
            "Plot correlation matrices",
            "Create an EDA dashboard/report"
        ],
        "estimated_days": 4,
        "project_task": "Create a comprehensive visual report detailing insights from a dataset."
    },
    "statistics": {
        "learning_objective": "Build a strong foundation in statistics for data analysis and ML.",
        "tasks": [
            "Understand mean, median, mode",
            "Learn variance and standard deviation",
            "Understand probability basics",
            "Study common statistical distributions",
            "Practice statistical interpretation"
        ],
        "estimated_days": 6,
        "project_task": "Conduct a statistical analysis and A/B test simulation on sample data."
    },
    "pytorch": {
        "learning_objective": "Learn deep learning fundamentals using the PyTorch framework.",
        "tasks": [
            "Understand PyTorch tensors and operations",
            "Learn to use datasets and dataloaders",
            "Define basic neural network architectures",
            "Implement a training and validation loop",
            "Complete a small deep learning project"
        ],
        "estimated_days": 8,
        "project_task": "Build and train a simple image classification neural network."
    }
}


def generate_career_roadmap(student: dict, internships: List[dict]) -> dict:
    """
    Generate a dynamic learning roadmap based on the student's current skill gaps.
    Preserves priority ordering from the skill gaps logic.
    """
    # 1. Fetch skill gaps
    gap_analysis = calculate_skill_gaps(student, internships)
    if not gap_analysis:
        return None

    skill_gaps = gap_analysis.get("skill_gaps", [])
    roadmap = []

    # 2. Generate roadmap items
    for gap in skill_gaps:
        skill_name = gap["skill"]
        priority = gap["priority"]
        normalized_skill = skill_name.strip().lower()

        # Get predefined content or fallback to generic
        content = SKILL_CONTENT_MAPPING.get(normalized_skill)
        if content:
            learning_objective = content["learning_objective"]
            tasks = content["tasks"]
            estimated_days = content["estimated_days"]
            project_task = content["project_task"]
        else:
            # Generic fallback for unknown skills
            learning_objective = f"Gain foundational knowledge and practical experience with {skill_name}."
            tasks = [
                f"Review official documentation and tutorials for {skill_name}",
                f"Understand core concepts and best practices",
                f"Set up a local environment or playground for {skill_name}",
                f"Complete introductory exercises"
            ]
            estimated_days = 5
            project_task = f"Build a small proof-of-concept project demonstrating {skill_name}."

        roadmap.append({
            "skill": skill_name,
            "priority": priority,
            "learning_objective": learning_objective,
            "tasks": tasks,
            "estimated_days": estimated_days,
            "project_task": project_task,
            "status": "Not Started"
        })

    # Note: Sorting is inherently preserved because `skill_gaps` is already
    # ordered HIGH -> MEDIUM -> LOW, and by frequency.

    return {
        "student_id": student.get("id"),
        "roadmap": roadmap
    }
