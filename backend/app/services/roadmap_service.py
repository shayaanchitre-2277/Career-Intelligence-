"""
Career Roadmap Service
======================
Generates an expandable, personalized learning roadmap per saved internship.
Grounded in:
- Actual saved internship skill requirements
- Student skill inventory and project evidence
- Verified application deadlines with daily vs. weekly granularity
- Stable task identifiers and persistent completion tracking across refreshes
- Shared learning tasks to eliminate duplicate effort across multiple saved roles
"""

from typing import List, Dict, Any, Optional, Set, Tuple
from datetime import datetime, timezone
import re
from app.services.saved_rubric_service import (
    normalize_skill_name,
    classify_skill_domain,
    TECH_ALIASES,
)

# Centralized application deadline thresholds (Phase 4)
DEADLINE_THRESHOLDS = {
    "DAILY_MAX_DAYS": 7,      # 0 to 7 days: Day-by-day preparation sprint
    "HYBRID_MAX_DAYS": 30,    # 8 to 30 days: Daily/weekly hybrid focused plan
    # > 30 days: Week-by-week learning plan
}

# Rich repository of learning objectives, practice tasks, and project capstones
SKILL_CONTENT_MAPPING = {
    "python": {
        "learning_objective": "Master Python fundamentals, idiomatic data structures, and backend scripts.",
        "tasks": [
            "Review Python syntax, list comprehensions, generators, and dictionary manipulation",
            "Master file I/O, error handling, and modular package organization",
            "Implement object-oriented design and typing hints for production readiness",
            "Solve targeted algorithmic and data processing practice problems"
        ],
        "estimated_hours": 12,
        "estimated_days": 5,
        "project_task": "Build an asynchronous CLI data processing utility with comprehensive unit tests."
    },
    "sql": {
        "learning_objective": "Master relational database schema design, indexing, and complex querying in SQL.",
        "tasks": [
            "Master multi-table JOINs (INNER, LEFT, FULL) and set operations",
            "Write aggregated analytical queries using GROUP BY, HAVING, and window functions",
            "Design Common Table Expressions (CTEs) and optimize slow subqueries",
            "Analyze query execution plans (EXPLAIN) and apply index optimizations"
        ],
        "estimated_hours": 10,
        "estimated_days": 4,
        "project_task": "Design a relational transactional schema and author complex reporting queries."
    },
    "postgresql": {
        "learning_objective": "Understand PostgreSQL administration, JSONB indexing, and concurrency control.",
        "tasks": [
            "Configure PostgreSQL schemas, primary keys, foreign key constraints, and cascading rules",
            "Leverage PostgreSQL JSONB operators, GIN indexes, and partial indexing",
            "Manage connection pooling and transactional isolation levels",
            "Write migration scripts using repeatable DDL best practices"
        ],
        "estimated_hours": 8,
        "estimated_days": 4,
        "project_task": "Build a PostgreSQL-backed service demonstrating JSONB document queries and indexing."
    },
    "javascript": {
        "learning_objective": "Master modern ECMAScript (ES6+), event loop mechanics, and asynchronous operations.",
        "tasks": [
            "Review Promises, async/await, closures, and prototypical inheritance",
            "Understand the browser/Node.js event loop, microtask queues, and memory leaks",
            "Work with DOM manipulation, browser events, and Fetch API",
            "Implement clean ES module architecture and bundling fundamentals"
        ],
        "estimated_hours": 10,
        "estimated_days": 4,
        "project_task": "Develop an interactive single-page component utilizing modern async data fetching."
    },
    "typescript": {
        "learning_objective": "Build type-safe, maintainable frontend and backend architectures with TypeScript.",
        "tasks": [
            "Master core types, interfaces, type aliases, and union/intersection types",
            "Utilize generics, utility types (Partial, Pick, Record), and type guards",
            "Configure tsconfig for strict type checking and build tooling",
            "Refactor dynamic JavaScript code to robust TypeScript with zero 'any' leaks"
        ],
        "estimated_hours": 8,
        "estimated_days": 4,
        "project_task": "Create a strictly typed API client SDK with discriminated unions for error handling."
    },
    "react": {
        "learning_objective": "Master React functional components, hooks, state machines, and rendering lifecycles.",
        "tasks": [
            "Master useState, useEffect, useCallback, useMemo, and custom hooks",
            "Implement clean component composition, prop drilling mitigation, and context providers",
            "Optimize render performance, memoization, and virtual DOM diffing",
            "Implement accessible form handling with client-side validation and feedback"
        ],
        "estimated_hours": 12,
        "estimated_days": 5,
        "project_task": "Build a responsive dashboard view featuring real-time state management and filters."
    },
    "fastapi": {
        "learning_objective": "Build high-throughput, self-documenting RESTful APIs with Python and FastAPI.",
        "tasks": [
            "Master routing, path/query parameters, and dependency injection patterns",
            "Define strict request/response data schemas using Pydantic V2 models",
            "Implement JWT bearer authentication, OAuth2 schemes, and exception handlers",
            "Connect asynchronous database sessions and configure background tasks"
        ],
        "estimated_hours": 10,
        "estimated_days": 4,
        "project_task": "Build a production-grade CRUD microservice with OpenAPI documentation and tests."
    },
    "docker": {
        "learning_objective": "Containerize full-stack services with multi-stage builds and Docker Compose.",
        "tasks": [
            "Understand containers, images, layering, and container runtimes",
            "Author efficient multi-stage Dockerfiles with minimal footprint and non-root execution",
            "Orchestrate multi-container dev environments (app + database + cache) with Compose",
            "Manage container volumes, networking, environment variables, and health checks"
        ],
        "estimated_hours": 8,
        "estimated_days": 3,
        "project_task": "Containerize a full-stack application and database with Docker Compose."
    },
    "machine learning": {
        "learning_objective": "Understand supervised/unsupervised machine learning workflows, evaluation, and tuning.",
        "tasks": [
            "Master exploratory data analysis, data cleansing, and feature engineering",
            "Train baseline classification and regression models (Linear, Logistic, Trees, Ensembles)",
            "Evaluate models using ROC-AUC, precision, recall, F1-score, and confusion matrices",
            "Implement cross-validation, hyperparameter tuning, and error diagnosis"
        ],
        "estimated_hours": 16,
        "estimated_days": 7,
        "project_task": "Train and evaluate an end-to-end predictive model on tabular domain data."
    },
    "scikit-learn": {
        "learning_objective": "Build production ML pipelines and transformers using the Scikit-Learn framework.",
        "tasks": [
            "Construct clean scikit-learn Pipelines combining Imputers, Scalers, and Encoders",
            "Train and benchmark multiple estimators using GridSearchCV and RandomizedSearchCV",
            "Implement custom transformer classes compatible with standard scikit-learn API",
            "Serialize and load trained pipelines for deployment using joblib"
        ],
        "estimated_hours": 10,
        "estimated_days": 5,
        "project_task": "Deploy a reproducible scikit-learn feature pipeline with model export."
    },
    "pandas": {
        "learning_objective": "Manipulate, clean, and aggregate structured datasets using Pandas.",
        "tasks": [
            "Master Series and DataFrame indexing, filtering, and conditional assignment",
            "Handle missing data, date parsing, and type conversions accurately",
            "Execute complex split-apply-combine aggregations and pivot tables",
            "Merge, concatenate, and join heterogeneous datasets efficiently"
        ],
        "estimated_hours": 8,
        "estimated_days": 4,
        "project_task": "Perform automated data ingestion and validation on real-world raw CSV feeds."
    },
    "aws": {
        "learning_objective": "Understand fundamental AWS cloud services (S3, EC2, Lambda, RDS) and IAM security.",
        "tasks": [
            "Understand IAM policies, roles, least-privilege principles, and security groups",
            "Configure Amazon S3 buckets, permissions, and lifecycle rules",
            "Deploy stateless container or serverless workloads using AWS services",
            "Review cloud observability, CloudWatch logs, and cost monitoring"
        ],
        "estimated_hours": 10,
        "estimated_days": 5,
        "project_task": "Deploy a serverless API or asset pipeline leveraging AWS cloud primitives."
    },
    "kubernetes": {
        "learning_objective": "Understand container orchestration, pods, deployments, and cluster services.",
        "tasks": [
            "Understand Kubernetes architecture (control plane, kubelet, pods, nodes)",
            "Author declarative manifests for Deployments, ReplicaSets, and Services",
            "Configure ConfigMaps, Secrets, liveness/readiness probes, and resource limits",
            "Debug cluster workloads using kubectl logs, describe, and port-forward"
        ],
        "estimated_hours": 12,
        "estimated_days": 5,
        "project_task": "Create production Kubernetes manifests for an HA web service and database."
    },
    "system design": {
        "learning_objective": "Architect scalable, fault-tolerant distributed web systems.",
        "tasks": [
            "Master horizontal vs. vertical scaling, load balancers, and reverse proxies",
            "Design caching strategies (read-through, write-behind, cache invalidation)",
            "Understand database sharding, replication, and CAP theorem tradeoffs",
            "Design asynchronous message queues and event-driven architectures"
        ],
        "estimated_hours": 14,
        "estimated_days": 6,
        "project_task": "Document a complete high-level and low-level system design architecture document."
    },
    "algorithms / dsa": {
        "learning_objective": "Strengthen algorithmic problem solving, time/space complexity, and core data structures.",
        "tasks": [
            "Master asymptotic notation (Big-O time and space analysis)",
            "Implement trees, graphs, heaps, and hash tables from first principles",
            "Practice graph traversals (BFS, DFS), dynamic programming, and binary search",
            "Solve targeted medium-difficulty coding challenges under timed conditions"
        ],
        "estimated_hours": 16,
        "estimated_days": 7,
        "project_task": "Implement an optimized pathfinding or indexing algorithm with benchmark tests."
    },
    "pytorch": {
        "learning_objective": "Build and train neural network models using PyTorch tensors, autograd, and modules.",
        "tasks": [
            "Master PyTorch tensor manipulation, autograd mechanics, and GPU device placement",
            "Construct modular neural architectures using torch.nn.Module and custom layers",
            "Implement training loops with loss functions, backprop, and learning rate optimizers",
            "Evaluate model performance and implement validation checkpoints with torch.save"
        ],
        "estimated_hours": 14,
        "estimated_days": 6,
        "project_task": "Train a custom deep learning classifier in PyTorch with validation metrics."
    },
    "tensorflow": {
        "learning_objective": "Design and export machine learning models using TensorFlow and Keras.",
        "tasks": [
            "Master tf.data input pipelines and high-performance dataset prefetching",
            "Build sequential and functional Keras models with custom callbacks and checkpoints",
            "Fine-tune hyperparameters and implement regularization to prevent overfitting",
            "Export models to SavedModel format for serving"
        ],
        "estimated_hours": 12,
        "estimated_days": 5,
        "project_task": "Build an end-to-end model pipeline and export via SavedModel format."
    },
    "node": {
        "learning_objective": "Develop asynchronous backend web services and REST endpoints using Node.js.",
        "tasks": [
            "Master Node.js event loop mechanics, non-blocking I/O, and Streams API",
            "Build modular RESTful API services with Express.js and middleware",
            "Implement authentication and environment configuration",
            "Write comprehensive integration tests using Jest or Mocha"
        ],
        "estimated_hours": 10,
        "estimated_days": 4,
        "project_task": "Build an event-driven Node.js backend microservice with automated test suites."
    },
    "node.js": {
        "learning_objective": "Develop asynchronous backend web services and REST endpoints using Node.js.",
        "tasks": [
            "Master Node.js event loop mechanics, non-blocking I/O, and Streams API",
            "Build modular RESTful API services with Express.js and middleware",
            "Implement authentication and environment configuration",
            "Write comprehensive integration tests using Jest or Mocha"
        ],
        "estimated_hours": 10,
        "estimated_days": 4,
        "project_task": "Build an event-driven Node.js backend microservice with automated test suites."
    },
    "django": {
        "learning_objective": "Build scalable web applications and REST APIs using the Django framework and ORM.",
        "tasks": [
            "Master Django model declarations, migrations, and ORM query optimization",
            "Build robust API endpoints using Django REST Framework (DRF) serializers",
            "Implement class-based views, authentication policies, and permission classes",
            "Configure caching and database connection pooling"
        ],
        "estimated_hours": 12,
        "estimated_days": 5,
        "project_task": "Build a Django REST Framework application with robust unit and integration tests."
    },
    "redis": {
        "learning_objective": "Implement in-memory caching, pub/sub messaging, and rate-limiting with Redis.",
        "tasks": [
            "Master Redis primitive data structures (Strings, Hashes, Lists, Sets, Sorted Sets)",
            "Design cache-aside, write-through, and TTL expiration patterns",
            "Implement distributed locking and sliding-window rate limiters",
            "Configure Redis persistence (RDB vs. AOF) and cluster connection pooling"
        ],
        "estimated_hours": 8,
        "estimated_days": 3,
        "project_task": "Implement an API rate limiter and response caching layer backed by Redis."
    }
}


def _slugify(text: str) -> str:
    """Create a URL/identifier-safe slug from a string."""
    clean = re.sub(r"[^a-zA-Z0-9]+", "_", text.strip().lower())
    return clean.strip("_") or "task"


def calculate_deadline_info(
    deadline_raw: Optional[Any],
    is_active: bool = True,
    now_dt: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Calculate verified deadline status and select daily vs. weekly schedule granularity.
    STRICT POLICY:
    - Never uses posted_at, created_at, or updated_at as deadline.
    - If deadline_raw is None or empty, returns 'Deadline unknown' and flexible weekly plan.
    - Calculates remaining days relative to consistent UTC timestamp.
    """
    now = now_dt or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)

    if not is_active:
        return {
            "has_deadline": False,
            "deadline_raw": None,
            "deadline_formatted": "Opportunity Inactive",
            "days_remaining": None,
            "time_remaining_label": "Inactive",
            "status": "inactive",
            "status_label": "Inactive Listing",
            "granularity": "inactive",
            "granularity_label": "Opportunity Inactive",
            "granularity_badge": "Inactive"
        }

    if not deadline_raw:
        return {
            "has_deadline": False,
            "deadline_raw": None,
            "deadline_formatted": "Deadline unknown",
            "days_remaining": None,
            "time_remaining_label": "Deadline unknown",
            "status": "flexible",
            "status_label": "Self-Paced Track",
            "granularity": "flexible_weekly",
            "granularity_label": "Flexible Weekly Plan (Not Deadline-Calibrated)",
            "granularity_badge": "Flexible Track"
        }

    # Parse ISO deadline string
    deadline_dt = None
    if isinstance(deadline_raw, datetime):
        deadline_dt = deadline_raw
    elif isinstance(deadline_raw, str):
        try:
            # Handle ISO formats like 2026-10-31T23:59:59Z or 2026-10-31
            clean_str = deadline_raw.replace("Z", "+00:00")
            if "T" in clean_str:
                deadline_dt = datetime.fromisoformat(clean_str)
            else:
                # Date only: assume end of day in UTC
                deadline_dt = datetime.fromisoformat(f"{clean_str}T23:59:59+00:00")
        except Exception:
            deadline_dt = None

    if not deadline_dt:
        return {
            "has_deadline": False,
            "deadline_raw": str(deadline_raw),
            "deadline_formatted": "Deadline unknown",
            "days_remaining": None,
            "time_remaining_label": "Deadline unknown",
            "status": "flexible",
            "status_label": "Self-Paced Track",
            "granularity": "flexible_weekly",
            "granularity_label": "Flexible Weekly Plan (Not Deadline-Calibrated)",
            "granularity_badge": "Flexible Track"
        }

    if deadline_dt.tzinfo is None:
        deadline_dt = deadline_dt.replace(tzinfo=timezone.utc)

    delta = deadline_dt - now
    # Round or ceiling days remaining
    days_remaining = int(delta.total_seconds() // 86400)
    # If deadline is today within hours, treat as 0 days
    if days_remaining == 0 and delta.total_seconds() > 0:
        days_remaining = 0

    deadline_formatted = deadline_dt.strftime("%b %d, %Y")

    if delta.total_seconds() < 0:
        return {
            "has_deadline": True,
            "deadline_raw": deadline_dt.isoformat(),
            "deadline_formatted": deadline_formatted,
            "days_remaining": days_remaining,
            "time_remaining_label": "Deadline passed",
            "status": "expired",
            "status_label": "Window Closed",
            "granularity": "expired",
            "granularity_label": "Past Deadline (Historical Record Preserved)",
            "granularity_badge": "Expired"
        }

    # Granularity thresholds
    daily_max = DEADLINE_THRESHOLDS["DAILY_MAX_DAYS"]
    hybrid_max = DEADLINE_THRESHOLDS["HYBRID_MAX_DAYS"]

    if days_remaining <= daily_max:
        label = "Today" if days_remaining == 0 else f"{days_remaining} day{'s' if days_remaining != 1 else ''} left"
        return {
            "has_deadline": True,
            "deadline_raw": deadline_dt.isoformat(),
            "deadline_formatted": deadline_formatted,
            "days_remaining": days_remaining,
            "time_remaining_label": label,
            "status": "urgent",
            "status_label": "Imminent Deadline",
            "granularity": "daily",
            "granularity_label": f"Day-by-Day Sprint ({days_remaining} Days Remaining)",
            "granularity_badge": "Daily Sprint"
        }
    elif days_remaining <= hybrid_max:
        weeks = max(1, round(days_remaining / 7))
        return {
            "has_deadline": True,
            "deadline_raw": deadline_dt.isoformat(),
            "deadline_formatted": deadline_formatted,
            "days_remaining": days_remaining,
            "time_remaining_label": f"{days_remaining} days left (~{weeks} wks)",
            "status": "active",
            "status_label": "Active Window",
            "granularity": "hybrid",
            "granularity_label": f"Daily/Weekly Hybrid Plan (~{weeks} Weeks Remaining)",
            "granularity_badge": "Hybrid Sprint"
        }
    else:
        weeks = round(days_remaining / 7)
        return {
            "has_deadline": True,
            "deadline_raw": deadline_dt.isoformat(),
            "deadline_formatted": deadline_formatted,
            "days_remaining": days_remaining,
            "time_remaining_label": f"~{weeks} weeks left",
            "status": "active",
            "status_label": "Long-Term Preparation",
            "granularity": "weekly",
            "granularity_label": f"Week-by-Week Learning Plan ({weeks} Weeks Remaining)",
            "granularity_badge": "Weekly Track"
        }


def calculate_internship_priority(
    deadline_info: Dict[str, Any],
    missing_skills_count: int,
    total_required_count: int,
    shared_skills_overlap_count: int
) -> Tuple[str, str, int]:
    """
    Compute priority level (HIGH, MEDIUM, LOW) and clear rationale.
    Scoring components (0–100 total):
    1. Deadline Urgency (0–40 pts): Imminent deadlines get highest urgency.
    2. Shared Skill Leverage (0–35 pts): High skill reuse across saved internships.
    3. Missing Skill Magnitude (0–25 pts): Proportion of required skills needing work.
    """
    days = deadline_info.get("days_remaining")
    status = deadline_info.get("status")

    # 1. Deadline urgency component
    if status == "expired" or status == "inactive":
        urgency_score = 0
        urgency_desc = "opportunity is closed/inactive"
    elif days is not None:
        if days <= 3:
            urgency_score = 40
            urgency_desc = f"critical deadline in {days} day{'s' if days != 1 else ''}"
        elif days <= 7:
            urgency_score = 32
            urgency_desc = f"urgent deadline in {days} days"
        elif days <= 14:
            urgency_score = 24
            urgency_desc = f"deadline in ~2 weeks ({days} days)"
        elif days <= 30:
            urgency_score = 16
            urgency_desc = f"closing in ~{max(1, round(days/7))} weeks"
        else:
            urgency_score = 8
            urgency_desc = "comfortable window (>30 days)"
    else:
        urgency_score = 12
        urgency_desc = "self-paced (deadline unknown)"

    # 2. Shared leverage component
    leverage_score = min(35, shared_skills_overlap_count * 10)
    leverage_desc = f"{shared_skills_overlap_count} skill{'s' if shared_skills_overlap_count != 1 else ''} shared with other saved roles"

    # 3. Missing skill magnitude component
    if total_required_count > 0:
        gap_ratio = missing_skills_count / total_required_count
        gap_score = int(gap_ratio * 25)
    else:
        gap_score = 0
    gap_desc = f"{missing_skills_count} missing skill{'s' if missing_skills_count != 1 else ''}"

    # If urgent deadline (<= 7 days) and has missing skills, it is High Priority
    is_urgent = (days is not None and days <= 7 and missing_skills_count > 0)
    has_shared_missing = (shared_skills_overlap_count >= 1 and missing_skills_count > 0)

    total_score = urgency_score + leverage_score + gap_score

    if status in ("expired", "inactive"):
        level = "LOW"
        rationale = f"Low Priority: {urgency_desc.capitalize()}. Progress is preserved for your learning reference."
    elif is_urgent or total_score >= 45 or (has_shared_missing and total_score >= 35):
        level = "HIGH"
        rationale = f"High Priority: {urgency_desc.capitalize()} with {gap_desc} and {leverage_desc}."
    elif total_score >= 25:
        level = "MEDIUM"
        rationale = f"Medium Priority: Balanced timeline with {gap_desc} ({leverage_desc})."
    else:
        level = "LOW"
        rationale = f"Low Priority: Manageable preparation requirement with {urgency_desc}."

    return level, rationale, total_score


def extract_student_skills_inventory(student: dict) -> Tuple[Set[str], Dict[str, str]]:
    """
    Extract normalized student skills and map each to its verified evidence source
    (direct student skill record or verified project evidence).
    """
    known_skills = set()
    evidence_map = {}

    for s in student.get("student_skills", []):
        raw_name = s.get("skill_name") or s.get("name") or ""
        if raw_name:
            norm = normalize_skill_name(raw_name)
            known_skills.add(norm)
            evidence_map[norm] = "Recorded in Student Profile Skills"

    for p in student.get("projects", []):
        p_title = p.get("title", "Portfolio Project")
        p_stack = p.get("tech_stack", [])
        if isinstance(p_stack, str):
            stack_items = [x.strip() for x in p_stack.split(",") if x.strip()]
        elif isinstance(p_stack, list):
            stack_items = p_stack
        else:
            stack_items = []

        for item in stack_items:
            norm = normalize_skill_name(str(item))
            known_skills.add(norm)
            if norm not in evidence_map:
                evidence_map[norm] = f"Demonstrated in Project '{p_title}'"

    return known_skills, evidence_map


def build_milestones_and_tasks(
    internship_id: Any,
    company: str,
    title: str,
    missing_skills: List[str],
    covered_skills: List[Dict[str, str]],
    granularity: str,
    days_remaining: Optional[int],
    shared_skills_map: Dict[str, List[str]],
    completed_task_ids: Set[str],
    application_status: str = "Saved"
) -> List[Dict[str, Any]]:
    """
    Build ordered, realistic daily or weekly milestones with stable task IDs.
    Assigns stable shared identifiers for skills that are identical across internships.
    """
    milestones = []
    iid = str(internship_id)

    # If student has zero missing skills, generate targeted application readiness roadmap
    if not missing_skills:
        app_task_id = f"task_spec_{iid}_tailor_resume"
        sub_task_id = f"task_spec_{iid}_submit_application"
        prep_milestone = {
            "id": f"milestone_{iid}_readiness",
            "title": "Application & Interview Readiness",
            "timeframe": "Sprint Prep" if granularity == "daily" else "Week 1",
            "objective": f"Your current skillset covers 100% of the core requirements for {company}. Focus on targeted resume alignment and interview execution.",
            "why_included": f"You have demonstrated matching experience for all stated requirements at {company}.",
            "tasks": [
                {
                    "id": app_task_id,
                    "title": f"Tailor resume bullet points to highlight matching experience for {company}",
                    "description": f"Emphasize projects featuring {', '.join([c['name'] for c in covered_skills[:3]])}.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1-2 hours",
                    "completed": app_task_id in completed_task_ids
                },
                {
                    "id": sub_task_id,
                    "title": f"Submit formal application on {company}'s official portal",
                    "description": f"Verify all portfolio links and apply for {title}.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 30 mins",
                    "completed": sub_task_id in completed_task_ids
                }
            ]
        }
        # Compute milestone completion
        t_list = prep_milestone["tasks"]
        prep_milestone["completed"] = all(t["completed"] for t in t_list) if t_list else False
        prep_milestone["progress_pct"] = round((sum(1 for t in t_list if t["completed"]) / len(t_list)) * 100) if t_list else 0
        return [prep_milestone]

    # Prerequisite-aware ordering:
    # 1. Core Languages (Python, JavaScript, Go, SQL)
    # 2. Frameworks & Data Libraries (React, FastAPI, Scikit-learn, Pandas)
    # 3. Infrastructure & Cloud (Docker, PostgreSQL, AWS, Kubernetes)
    # 4. Advanced Systems & Synthesis (System Design, Deep Learning, PyTorch)
    def skill_order_rank(name: str) -> int:
        n = name.lower()
        if any(x in n for x in ["python", "javascript", "typescript", "sql", "c++", "go", "java"]):
            return 1
        if any(x in n for x in ["react", "fastapi", "vue", "django", "pandas", "scikit", "flask", "node"]):
            return 2
        if any(x in n for x in ["docker", "postgres", "aws", "gcp", "redis", "kubernetes", "linux"]):
            return 3
        return 4

    ordered_skills = sorted(missing_skills, key=skill_order_rank)

    # Schedule mapping based on granularity
    if granularity == "daily":
        # Day-by-Day Sprint (0 to 7 days)
        # Prioritize top 2 most urgent skills; allocate final day for application submission
        days_avail = max(1, days_remaining if days_remaining is not None else 5)
        for idx, skill in enumerate(ordered_skills[:days_avail]):
            day_num = idx + 1
            skill_slug = _slugify(skill)
            content = SKILL_CONTENT_MAPPING.get(skill.lower())

            # Check if skill is shared across other saved internships
            other_companies = [c for c in shared_skills_map.get(skill, []) if c != company]
            is_shared = len(other_companies) > 0

            shared_task_id = f"task_shared_{skill_slug}_sprint_practice"
            why_text = f"Required by {company} for {title}. " + (
                f"Also advances your saved roadmap for {', '.join(other_companies)}." if is_shared else "Essential prerequisite."
            )

            tasks = [
                {
                    "id": shared_task_id,
                    "title": f"Rapid refresher: Core syntax & key APIs for {skill}",
                    "description": content["tasks"][0] if content else f"Review official documentation and core patterns for {skill}.",
                    "is_shared": is_shared,
                    "shared_with": other_companies,
                    "shared_note": f"Shared skill: advances roadmap for {', '.join(other_companies)}" if is_shared else None,
                    "estimated_duration": "Est. 2-3 hours",
                    "completed": shared_task_id in completed_task_ids
                }
            ]

            if content and len(content["tasks"]) > 1:
                spec_task_id = f"task_spec_{iid}_{skill_slug}_targeted_exercise"
                tasks.append({
                    "id": spec_task_id,
                    "title": f"Targeted application practice: {skill}",
                    "description": content["tasks"][1],
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1-2 hours",
                    "completed": spec_task_id in completed_task_ids
                })

            milestone = {
                "id": f"milestone_{iid}_day_{day_num}",
                "title": f"Day {day_num}: {skill} High-Impact Practice",
                "timeframe": f"Day {day_num}",
                "skill": skill,
                "objective": content["learning_objective"] if content else f"Acquire practical proficiency in {skill}.",
                "why_included": why_text,
                "tasks": tasks
            }
            milestone["completed"] = all(t["completed"] for t in tasks) if tasks else False
            milestone["progress_pct"] = round((sum(1 for t in tasks if t["completed"]) / len(tasks)) * 100) if tasks else 0
            milestones.append(milestone)

        # Final Day Sprint: Application & Project Alignment
        final_day = len(milestones) + 1
        is_already_applied = application_status in ("Applied", "Interviewing", "Offer")

        if is_already_applied:
            prep_task_id = f"task_spec_{iid}_interview_architecture_review"
            defense_task_id = f"task_spec_{iid}_portfolio_code_defense"
            final_tasks = [
                {
                    "id": prep_task_id,
                    "title": f"Technical interview prep: Review {company} tech stack & engineering patterns",
                    "description": f"Prepare architectural talking points highlighting your practice with {', '.join(ordered_skills[:2])}.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1-2 hours",
                    "completed": prep_task_id in completed_task_ids
                },
                {
                    "id": defense_task_id,
                    "title": f"Prepare live portfolio walkthrough and code defense for {company}",
                    "description": "Walk through your GitHub project code, system architecture decisions, and tradeoffs.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1 hour",
                    "completed": defense_task_id in completed_task_ids
                }
            ]
            final_milestone = {
                "id": f"milestone_{iid}_day_{final_day}",
                "title": f"Day {final_day}: Technical Interview & Project Defense Preparation",
                "timeframe": f"Day {final_day}",
                "skill": "Technical Interview Readiness",
                "objective": f"Your application for {company} is already submitted. Focus on technical interview preparation, project architecture defense, and role-specific talking points.",
                "why_included": "Direct interview preparation: your application is currently under review.",
                "tasks": final_tasks,
                "completed": all(t["completed"] for t in final_tasks),
                "progress_pct": round((sum(1 for t in final_tasks if t["completed"]) / len(final_tasks)) * 100)
            }
        else:
            tailor_task_id = f"task_spec_{iid}_align_resume_final"
            submit_task_id = f"task_spec_{iid}_submit_before_deadline"
            final_tasks = [
                {
                    "id": tailor_task_id,
                    "title": f"Tailor resume & highlight project proof for {company}",
                    "description": f"Explicitly list your newly practiced skills ({', '.join(ordered_skills[:2])}) in your profile/resume.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1 hour",
                    "completed": tailor_task_id in completed_task_ids
                },
                {
                    "id": submit_task_id,
                    "title": f"Submit verified application for {company}",
                    "description": f"Submit prior to closing deadline ({days_avail} days). Keep practicing during review.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 30 mins",
                    "completed": submit_task_id in completed_task_ids
                }
            ]
            final_milestone = {
                "id": f"milestone_{iid}_day_{final_day}",
                "title": f"Day {final_day}: Application Submission & Project Verification",
                "timeframe": f"Day {final_day}",
                "skill": "Application Submission",
                "objective": f"Ensure your application for {company} is finalized and submitted before the deadline closes.",
                "why_included": "Critical final step: ensures preparation directly translates into a submitted application.",
                "tasks": final_tasks,
                "completed": all(t["completed"] for t in final_tasks),
                "progress_pct": round((sum(1 for t in final_tasks if t["completed"]) / len(final_tasks)) * 100)
            }
        milestones.append(final_milestone)

    else:
        # Weekly or Hybrid Granularity (Week 1, Week 2, ...)
        week_count = 1
        for skill in ordered_skills:
            skill_slug = _slugify(skill)
            content = SKILL_CONTENT_MAPPING.get(skill.lower())

            other_companies = [c for c in shared_skills_map.get(skill, []) if c != company]
            is_shared = len(other_companies) > 0

            why_text = f"Required by {company} for {title}."
            if is_shared:
                why_text += f" Completing this also satisfies requirements for {', '.join(other_companies)}."

            # Stable task IDs (foundations and practice are skill-level stable; capstones are company-specific)
            task_foundations_id = f"task_shared_{skill_slug}_foundations"
            task_practice_id = f"task_shared_{skill_slug}_practice"
            task_capstone_id = f"task_spec_{iid}_{skill_slug}_capstone"

            skill_tasks = [
                {
                    "id": task_foundations_id,
                    "title": f"Master core principles and architecture of {skill}",
                    "description": content["tasks"][0] if content else f"Review official guides, design patterns, and idiomatic practices for {skill}.",
                    "is_shared": is_shared,
                    "shared_with": other_companies,
                    "shared_note": f"Shared learning task with {', '.join(other_companies)}" if is_shared else None,
                    "estimated_duration": f"Est. ~{content['estimated_days']} days" if content else "Est. ~3 days",
                    "completed": task_foundations_id in completed_task_ids
                },
                {
                    "id": task_practice_id,
                    "title": f"Hands-on exercises and integration challenges for {skill}",
                    "description": content["tasks"][1] if content and len(content["tasks"]) > 1 else f"Implement small practical exercises demonstrating {skill}.",
                    "is_shared": is_shared,
                    "shared_with": other_companies,
                    "shared_note": f"Shared practice: contributes to {', '.join(other_companies)}" if is_shared else None,
                    "estimated_duration": "Est. ~2 days",
                    "completed": task_practice_id in completed_task_ids
                },
                {
                    "id": task_capstone_id,
                    "title": f"Build practical synthesis project for {company}: {skill}",
                    "description": content.get("project_task") if content else f"Build a proof-of-concept project demonstrating {skill} for your portfolio.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. ~3 days",
                    "completed": task_capstone_id in completed_task_ids
                }
            ]

            milestone = {
                "id": f"milestone_{iid}_week_{week_count}",
                "title": f"Week {week_count}: {skill} Mastery & Project",
                "timeframe": f"Week {week_count}",
                "skill": skill,
                "objective": content["learning_objective"] if content else f"Master practical application of {skill}.",
                "why_included": why_text,
                "tasks": skill_tasks,
                "completed": all(t["completed"] for t in skill_tasks),
                "progress_pct": round((sum(1 for t in skill_tasks if t["completed"]) / len(skill_tasks)) * 100)
            }
            milestones.append(milestone)
            week_count += 1

        # Final Week: Capstone Review & Application/Interview Preparation
        is_already_applied = application_status in ("Applied", "Interviewing", "Offer")
        if is_already_applied:
            prep_tailor_id = f"task_spec_{iid}_interview_portfolio_readiness"
            prep_mock_id = f"task_spec_{iid}_interview_mock_defense"
            final_tasks = [
                {
                    "id": prep_tailor_id,
                    "title": f"Align GitHub repositories and project documentation for {company}",
                    "description": f"Ensure all project READMEs, architecture diagrams, and deployed links are up-to-date.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 2 hours",
                    "completed": prep_tailor_id in completed_task_ids
                },
                {
                    "id": prep_mock_id,
                    "title": f"Technical interview simulation & system design walkthrough for {title}",
                    "description": f"Simulate technical questions regarding your implemented capstones and core competencies.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 1.5 hours",
                    "completed": prep_mock_id in completed_task_ids
                }
            ]
            final_milestone = {
                "id": f"milestone_{iid}_week_{week_count}",
                "title": f"Week {week_count}: Interview Readiness & Technical Portfolio Defense",
                "timeframe": f"Week {week_count}",
                "skill": "Technical Interview Readiness",
                "objective": f"Your application for {company} is already submitted. Complete final interview readiness checklist and system design defense.",
                "why_included": "Direct bridge between your completed projects and employer interview rounds.",
                "tasks": final_tasks,
                "completed": all(t["completed"] for t in final_tasks),
                "progress_pct": round((sum(1 for t in final_tasks if t["completed"]) / len(final_tasks)) * 100)
            }
        else:
            final_tailor_id = f"task_spec_{iid}_final_portfolio_review"
            final_apply_id = f"task_spec_{iid}_final_application_dispatch"
            final_tasks = [
                {
                    "id": final_tailor_id,
                    "title": f"Align resume and GitHub repositories for {company}",
                    "description": f"Add links to your completed projects and update profile skill tags.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 2 hours",
                    "completed": final_tailor_id in completed_task_ids
                },
                {
                    "id": final_apply_id,
                    "title": f"Submit application & track status on {company}'s portal",
                    "description": f"Submit formal application for {title} and log reference ID in Application Tracker.",
                    "is_shared": False,
                    "shared_with": [],
                    "estimated_duration": "Est. 30 mins",
                    "completed": final_apply_id in completed_task_ids
                }
            ]
            final_milestone = {
                "id": f"milestone_{iid}_week_{week_count}",
                "title": f"Week {week_count}: Final Capstone Polish & Application",
                "timeframe": f"Week {week_count}",
                "skill": "Application Dispatch",
                "objective": f"Complete final interview readiness checklist and submit verified application to {company}.",
                "why_included": "Direct bridge between your completed projects and employer consideration.",
                "tasks": final_tasks,
                "completed": all(t["completed"] for t in final_tasks),
                "progress_pct": round((sum(1 for t in final_tasks if t["completed"]) / len(final_tasks)) * 100)
            }
        milestones.append(final_milestone)

    return milestones


def generate_multi_internship_roadmap(
    student: dict,
    saved_internships: List[dict],
    completed_task_ids: Optional[Set[str]] = None,
    now_dt: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Generate an expandable collection of personalized roadmaps, one per saved internship.
    - Accurately computes matching vs missing skills using student inventory & projects.
    - Evaluates verified application deadlines and assigns daily vs weekly granularity.
    - Links shared learning tasks across internships so progress is shared where appropriate.
    - Computes transparent priority ranking.
    """
    student_id = student.get("id")
    completed_ids = set(completed_task_ids or [])

    if not saved_internships:
        return {
            "student_id": student_id,
            "saved_internships_count": 0,
            "tracked_internships_count": 0,
            "applied_count": 0,
            "saved_count": 0,
            "internships": [],
            "message": "No saved or applied internships found. Browse recommendations and save or apply to internships to generate your personalized roadmaps."
        }

    known_skills, evidence_map = extract_student_skills_inventory(student)

    # 1. First pass: extract all required skills per internship and build cross-internship shared map
    internship_records = []
    skill_demand_counts: Dict[str, List[str]] = {}

    for row in saved_internships:
        raw_internship = row.get("internships") or row.get("internship") or row
        if not raw_internship or not isinstance(raw_internship, dict):
            continue

        iid = raw_internship.get("id")
        company = raw_internship.get("company", "Company")
        title = raw_internship.get("title", "Internship")
        is_active = raw_internship.get("is_active", True)
        apply_url = raw_internship.get("apply_url")
        deadline_raw = raw_internship.get("deadline")
        app_status = row.get("application_status") or row.get("status") or "Saved"

        # Extract and normalize required skills
        raw_skills = raw_internship.get("required_skills") or []
        if isinstance(raw_skills, str):
            raw_skills = [x.strip() for x in raw_skills.split(",") if x.strip()]

        normalized_required = []
        for s in raw_skills:
            norm = normalize_skill_name(str(s))
            if norm and norm not in normalized_required:
                normalized_required.append(norm)

        # Track cross-role skill demand
        for norm in normalized_required:
            if norm not in skill_demand_counts:
                skill_demand_counts[norm] = []
            if company not in skill_demand_counts[norm]:
                skill_demand_counts[norm].append(company)

        internship_records.append({
            "saved_row_id": row.get("id"),
            "internship_id": iid,
            "company": company,
            "title": title,
            "is_active": is_active,
            "apply_url": apply_url,
            "application_status": app_status,
            "deadline_raw": deadline_raw,
            "required_skills": normalized_required,
            "raw_obj": raw_internship
        })

    # 2. Second pass: compute gaps, deadlines, priority, and milestones for each saved internship
    built_internships = []

    for item in internship_records:
        iid = item["internship_id"]
        company = item["company"]
        title = item["title"]
        req_skills = item["required_skills"]
        app_status = item["application_status"]

        # Identify covered vs missing skills
        covered = []
        missing = []

        for skill in req_skills:
            if skill in known_skills:
                covered.append({
                    "name": skill,
                    "evidence": evidence_map.get(skill, "Verified in student background")
                })
            else:
                missing.append(skill)

        # Calculate deadline status and granularity
        deadline_info = calculate_deadline_info(
            item["deadline_raw"],
            is_active=item["is_active"],
            now_dt=now_dt
        )

        # Count how many missing skills overlap with other saved internships
        shared_overlap_count = sum(1 for m in missing if len(skill_demand_counts.get(m, [])) > 1)

        # Calculate priority level and explanation
        prio_level, prio_rationale, prio_score = calculate_internship_priority(
            deadline_info=deadline_info,
            missing_skills_count=len(missing),
            total_required_count=len(req_skills),
            shared_skills_overlap_count=shared_overlap_count
        )

        # Build personalized milestones
        milestones = build_milestones_and_tasks(
            internship_id=iid,
            company=company,
            title=title,
            missing_skills=missing,
            covered_skills=covered,
            granularity=deadline_info["granularity"],
            days_remaining=deadline_info.get("days_remaining"),
            shared_skills_map=skill_demand_counts,
            completed_task_ids=completed_ids,
            application_status=app_status
        )

        # Calculate total tasks and completion percentage
        all_tasks = [t for m in milestones for t in m.get("tasks", [])]
        total_tasks = len(all_tasks)
        completed_tasks = sum(1 for t in all_tasks if t.get("completed"))
        completion_pct = round((completed_tasks / total_tasks) * 100) if total_tasks > 0 else 0

        # Overall internship roadmap status
        if completion_pct == 100:
            overall_status = "Completed"
        elif completion_pct > 0:
            overall_status = "In Progress"
        else:
            overall_status = "Not Started"

        built_internships.append({
            "internship_id": iid,
            "company": company,
            "title": title,
            "is_active": item["is_active"],
            "apply_url": item["apply_url"],
            "application_status": app_status,
            "deadline": deadline_info,
            "priority": {
                "level": prio_level,
                "reason": prio_rationale,
                "score": prio_score
            },
            "metrics": {
                "total_required_skills": len(req_skills),
                "missing_skills_count": len(missing),
                "covered_skills_count": len(covered),
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "completion_percentage": completion_pct,
                "status": overall_status
            },
            "covered_skills": covered,
            "missing_skills": missing,
            "milestones": milestones
        })

    # Sort internships by priority score descending, then by deadline days remaining ascending
    def sort_key(x):
        prio = x["priority"]["score"]
        days = x["deadline"].get("days_remaining")
        # Lower days remaining = more urgent
        days_factor = 999 if days is None or days < 0 else days
        return (-prio, days_factor)

    built_internships.sort(key=sort_key)

    # Compute overall roadmap completion across all saved internships
    grand_total_tasks = sum(i["metrics"]["total_tasks"] for i in built_internships)
    grand_completed_tasks = sum(i["metrics"]["completed_tasks"] for i in built_internships)
    grand_completion_pct = round((grand_completed_tasks / grand_total_tasks) * 100) if grand_total_tasks > 0 else 0

    applied_count = sum(1 for i in built_internships if i.get("application_status") in ("Applied", "Interviewing", "Offer"))
    saved_count = sum(1 for i in built_internships if i.get("application_status") not in ("Applied", "Interviewing", "Offer"))

    return {
        "student_id": student_id,
        "saved_internships_count": len(built_internships),
        "tracked_internships_count": len(built_internships),
        "applied_count": applied_count,
        "saved_count": saved_count,
        "overall_completion_percentage": grand_completion_pct,
        "total_tasks": grand_total_tasks,
        "completed_tasks": grand_completed_tasks,
        "internships": built_internships
    }


def generate_career_roadmap(
    student: dict,
    internships: List[dict],
    saved_internships: Optional[List[dict]] = None
) -> dict:
    """
    Backwards-compatible wrapper that generates the multi-internship roadmap
    when saved internships exist, and also provides a flattened roadmap summary.
    """
    multi = generate_multi_internship_roadmap(
        student=student,
        saved_internships=saved_internships or [],
        completed_task_ids=set()
    )

    # Flatten milestones for any legacy consumer expecting "roadmap": [...]
    seen_skills = set()
    flat_roadmap = []
    for intern in multi.get("internships", []):
        for m in intern.get("milestones", []):
            s_name = m.get("skill") or m.get("title")
            if s_name in seen_skills:
                continue
            seen_skills.add(s_name)
            prio = "HIGH" if m.get("is_shared") or intern.get("priority", {}).get("level") == "HIGH" else "MEDIUM"
            task_titles = [t["title"] for t in m.get("tasks", [])]
            flat_roadmap.append({
                "skill": s_name,
                "priority": prio,
                "learning_objective": m.get("objective"),
                "tasks": task_titles,
                "estimated_days": 4,
                "project_task": f"Complete hands-on exercise for {intern.get('company')}",
                "status": "Completed" if m.get("completed") else "Not Started"
            })

    flat_roadmap.sort(key=lambda x: 0 if x["priority"] == "HIGH" else 1)

    return {
        "student_id": student.get("id"),
        "roadmap": flat_roadmap,
        "multi_roadmap": multi
    }
