 <p align="center">
  <img src="frontend/src/assets/images/logo.svg" alt="AgentForge" width="280" />
</p>

<p align="center">
  <strong>Build. Customize. Deploy. Your own AI agents.</strong>
</p>

<p align="center">
  An open-source platform to create, personalize, and manage AI agents with your own infrastructure.
</p>

<p align="center">
  <a href="https://agentforge-iheb15m.vercel.app/"><strong>🌐 Live Demo</strong></a>
  ·
  <a href="https://github.com/iheb15M/AgentForge"><strong>⭐ GitHub Repository</strong></a>
  ·
  <a href="https://github.com/iheb15M/AgentForge/issues"><strong>🐛 Report an Issue</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-beta-cbe174?style=for-the-badge" alt="Beta" />
  <img src="https://img.shields.io/github/stars/iheb15M/AgentForge?style=for-the-badge&logo=github&color=181717" alt="GitHub Stars" />
  <img src="https://img.shields.io/github/forks/iheb15M/AgentForge?style=for-the-badge&logo=github&color=181717" alt="GitHub Forks" />
  <img src="https://img.shields.io/github/issues/iheb15M/AgentForge?style=for-the-badge&color=orange" alt="GitHub Issues" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=flat&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=flat&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white" alt="Docker" />
</p>

---

## Overview

Creating an AI agent shouldn't require building an entire AI infrastructure from scratch.

This project provides a platform where users can create, customize, and manage their own AI agents through a centralized interface.

Every agent can have its own identity, personality, communication style, appearance, and dedicated access token.

From customer support assistants to technical guides and specialized conversational agents, the platform provides the foundation for building personalized AI experiences.

**Your agents. Your configurations. Your infrastructure.**

## ✨ Features

- **Agent Creation:** Create multiple personalized AI agents.
- **Custom Personas:** Define each agent's role, personality, and behavior.
- **Communication Tones:** Configure how agents communicate with users.
- **Visual Customization:** Set individual theme colors and profile images.
- **Dedicated Access Tokens:** Each agent receives its own permanent token associated with its owner.
- **Agent Management:** Manage your agents from a centralized dashboard.
- **Public Chat Interface:** Make your agents accessible through a dedicated chat experience.
- **AI Security Pipeline:** Process public chat replies through a backend security pipeline.
- **Self-Hosted Inference:** Run AI models through your own vLLM infrastructure.
- **API Documentation:** Explore backend endpoints through Swagger/OpenAPI.

## 🖼️ Screenshots


<p align="center">
  <img src="docs/images/dashboard.png" alt="Dashboard Preview" width="90%" />
</p>

<p align="center">
  <sub>Dashboard preview</sub>
</p>

<p align="center">
  <img src="docs/images/agent-creation.png" alt="Agent Creation Preview" width="90%" />
</p>

<p align="center">
  <sub>Agent customization</sub>
</p>

<p align="center">
  <img src="docs/images/chat.png" alt="Public Chat Preview" width="50%" />
</p>

<p align="center">
  <sub>Public agent chat</sub>
</p>

## 🏗️ Architecture

The application uses a modular backend architecture with dedicated services for application data, caching, storage, and AI inference.

```text
                       ┌───────────────────┐
                       │      Frontend     │
                       │    React + Vite   │
                       └─────────┬─────────┘
                                 │
                                 ▼
                       ┌───────────────────┐
                       │    NestJS API     │
                       │  Business Logic   │
                       │  AI Orchestration │
                       │  Security Pipeline│
                       └─────────┬─────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
       ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
       │ PostgreSQL  │    │    Redis    │    │    MinIO    │
       │  + pgvector │    │             │    │             │
       └─────────────┘    └─────────────┘    └─────────────┘
                                 │
                                 ▼
                       ┌───────────────────┐
                       │   vLLM Services   │
                       │                   │
                       │   Chat Model      │
                       │   Embedding Model │
                       └───────────────────┘
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL, pgvector |
| Cache | Redis |
| Object Storage | MinIO |
| AI Inference | vLLM |
| Chat Model | Qwen-based model |
| Embedding Model | Qwen3-Embedding-4B |
| Infrastructure | Docker, Docker Compose |

## 🚀 Getting Started

### Prerequisites

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Docker Compose
- NVIDIA GPU with compatible NVIDIA Container Toolkit / Docker GPU support for the default AI inference configuration.

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/iheb15M/AgentForge.git

cd AgentForge
```

**2. Start the application**

```bash
docker compose up --build
```

**3. Access the application**

| Service | Address |
|---|---|
| Web Application | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger Documentation | http://localhost:8000/docs |
| OpenAPI Schema | http://localhost:8000/openapi.json |
| Health Check | http://localhost:8000/health |

### Infrastructure Configuration

The default Docker Compose configuration starts the application infrastructure.

| Service | Internal Address | Host Port |
|---|---|---|
| PostgreSQL | `db:5432` | `5433` |
| Redis | `redis:6379` | `6379` |
| MinIO | `minio:9000` | `9000` |
| Chat Inference | `vllm:8000` | Internal only |
| Embeddings | `vllm-embed:8000` | Internal only |

**Database defaults**

| Configuration | Value |
|---|---|
| Database | `agentforge` |
| Username | `agentforge` |
| Password | `agentforge` |
| Host port | `5433` |

The initial startup also creates the `agentforge_test` database.

The embedding service uses `Qwen/Qwen3-Embedding-4B` with FP8 weights. Both model services communicate with the backend through the internal Docker network and share GPU resources.

> The default configuration is designed around the configured NVIDIA GPU environment. Adjust model-serving configurations according to your available hardware before deployment.

## 💻 Development

You can run the frontend and backend independently while keeping the supporting infrastructure available through Docker Compose.

### Backend

```powershell
cd backend

npm install

copy .env.example .env

npm run start:dev
```

### Frontend

```powershell
cd frontend

npm install

npm run dev
```

The frontend uses `http://localhost:8000` as its default API address. You can override it through `VITE_API_URL`.

### Local AI Services

When running the backend directly on your host machine, start the model services using the development override:

```powershell
docker compose -f docker-compose.yml -f docker-compose.vllm-host.yml up vllm vllm-embed
```

The development configuration exposes:

- Chat inference: `http://localhost:8001`
- Embeddings: `http://localhost:8002`

This override is intended for local development. The default Compose configuration keeps the model servers internal.

## 🔐 Security

Security is an important part of the agent execution pipeline.

Public chat responses pass through the backend security pipeline before reaching the chat interface.

Security implementation:

```text
backend/src/modules/ai/security
```

The default infrastructure also keeps model-serving endpoints isolated from direct host access.

## 🧪 Testing

Run backend tests from the backend directory:

```powershell
cd backend

npm test

npm run test:e2e
```

Make sure the required database and Redis services are running before executing the tests.

## 🗺️ Roadmap

The beta release is an opportunity to collect feedback, improve the platform, and expand its capabilities.

Planned improvements:

- [ ] Retrieval-Augmented Generation (RAG).
- [ ] Agent knowledge bases and document management.
- [ ] Expanded agent customization.
- [ ] Additional model configurations.
- [ ] More integration options.
- [ ] Agent analytics and monitoring.
- [ ] Improved deployment flexibility.
- [ ] Expanded developer documentation.

Have an idea? Feel free to open an issue and share it.

## 🤝 Contributing

Contributions are welcome!

Whether you're fixing a bug, improving documentation, suggesting a feature, or contributing new functionality, your contribution can help improve the project.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run the relevant tests.
5. Submit a Pull Request with a clear description.

For significant changes, please open an issue first to discuss your proposal.

## 💬 Community & Support

Found a bug or have a suggestion?

- [Open an Issue](https://github.com/iheb15M/AgentForge/issues)
- [Explore Discussions](https://github.com/iheb15M/AgentForge/discussions)
- [View the Source Code](https://github.com/iheb15M/AgentForge)

Feedback, ideas, and contributions are always appreciated.

## 📄 License

The licensing terms will be defined in the repository's `LICENSE` file.

---

<p align="center">
  <strong>Build your agents. Make them yours. Forge something new.</strong>
</p>

<p align="center">
  If you find this project useful, consider giving it a ⭐ on GitHub.
</p>

<p align="center">
  Made with ❤️ by
  <a href="https://github.com/iheb15M">Iheb Mejri</a>
  ·
  <a href="https://www.linkedin.com/in/iheb-mejri">LinkedIn</a>
</p>