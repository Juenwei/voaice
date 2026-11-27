

## Python version: follow .python-version


## Dependencies: Listed on uv.lock
- **FastAPI** - (Python backend framework) Web framework for building APIs with Python
- **FastAPI CLI** - Provides the `fastapi dev` development server command
- **Uvicorn** - ASGI web server that runs the FastAPI application
- **pydantic-settings** - Loads and validates application settings from environment variables

- **Supabase** - (Hosts PostgreSQL)
- **SQLAlchemy** - (Lets Python work with database tables.) Define and query database tables from Python
- **Alembic** - (Tracks database schema changes for your team.) Manage database schema migrations
- **uv** - (Manages your Python dependencies.) Python project and package manager

- **psycopg[binary]** - PostgreSQL driver
- **pydantic-settings** - Load configuration from .env

- **Latest Update** - By JuenWei
- *langchain*
- *langchain-community*
- *langchain-google-genai*
- *python-dotenv*


## Getting Started

1. Install dependencies
```
uv sync
```
This creates the .venv virtual environment (if needed) and installs the project dependencies defined in pyproject.toml and uv.lock.


2. Configure environment variables
- Copy .env.example
- Rename as .env
- Update the necessary input


3. Run development server
```
uv run fastapi dev app/main.py
```

4. Open the following browser
API: http://127.0.0.1:8000
Swagger UI: http://127.0.0.1:8000/docs
ReDoc: http://127.0.0.1:8000/redoc

## Practice Guidance RAG

Place therapist-reviewed, text-searchable PDF guidance in `knowledge_base/`.
Set `MONGODB_ATLAS_CLUSTER_URI` and `GEMINI_API_KEY` in `.env`; the optional
`RAG_*` settings in `.env.example` select the database, collection, vector
index, and document folder. The ingester reads embedded PDF text; scanned or
outlined-text PDFs need to be converted to a text-searchable PDF before adding
them to the knowledge base.

The ingestion command uses Gemini's 768-dimensional `gemini-embedding-2`
embeddings, splits each PDF page into 500-character chunks with 100 characters
of overlap, and stores the source filename and page with each chunk:

```powershell
uv run python -m app.services.rag.RagIngest
```

The Atlas cluster and connection URI are the MongoDB deployment you already
created. The Vector Search index is a separate configuration within that
existing cluster and collection; it is not another cluster. Create the Atlas
Vector Search index before ingestion if it does not exist. It must use the
configured index name, an `embedding` vector field with 768
dimensions, and cosine similarity. For the default index name, the definition
is:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    }
  ]
}
```

Create it in Atlas Search & Vector Search. On Atlas tiers that allow index
creation through the API, ingestion can create it with:

```powershell
uv run python -m app.services.rag.RagIngest --create-index
```

The personalized endpoint is `GET /api/v1/analytics/{child_id}/practice-guidance`.
It retrieves up to ten matching chunks and returns caregiver-friendly guidance
with source/page citations after the existing ten-completed-game unlock. Like
the current analytics route, it is development-only until authentication and
child ownership checks are implemented.


## Team Guidelines

Keep pyproject.toml and uv.lock committed to Git.

Do not commit .venv/, .env, or __pycache__/.

Do not commit feature, Code Logic to main.py, All feature shall stay at individial python file and routed with api router.

Do not Merge by your own use Merge Request instead

Update uv.lock and commit it whenever dependencies change.

Use uv sync --locked to verify and install dependencies without changing the committed lockfile.

Ensure the project uses the required Python version specified in .python-version and pyproject.toml.

Adding your GEMINI_API_KEY in .env is compulsory, Due to new added few AI Feature, Will place to project API in future once trainer gave.

## Dependencies

Project dependencies are managed through pyproject.toml and uv.lock. Do not install project packages manually unless necessary; use uv add <package> to add dependencies. uv add updates both pyproject.toml and uv.lock, so you do not need to run uv lock separately. If you edit pyproject.toml manually or change dependency constraints, run uv lock to update the lockfile, then commit both files.
