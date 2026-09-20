export const mockProjects = [
  {
    id: 1,
    title: "Financial Fraud Detection Classifier",
    type: "Machine Learning",
    description: "Built an end-to-end pipeline to detect fraudulent transactions using an imbalanced dataset.",
    tech: ["XGBoost", "SMOTE", "Scikit-learn"],
    metrics: "94.2% Precision",
    link: "github.com/aditya-sharma-ml/fraud-detection"
  },
  {
    id: 2,
    title: "Multilingual Sentiment Analysis Pipeline",
    type: "NLP",
    description: "Deployed a transformer-based model via FastAPI for real-time sentiment analysis of text.",
    tech: ["PyTorch", "Transformers", "FastAPI"],
    metrics: "<120ms latency",
    link: "github.com/aditya-sharma-ml/sentiment-api"
  },
  {
    id: 3,
    title: "Distributed Log Indexer",
    type: "Systems",
    description: "Created a high-throughput logging system using Redis for caching and SQLite for persistence.",
    tech: ["SQLite", "Redis", "REST APIs"],
    metrics: "5000 req/sec",
    link: "github.com/aditya-sharma-ml/log-indexer"
  }
];
