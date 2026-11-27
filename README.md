# InsightLab

IWD (01AL0501) Experiments 5 to 12 by **Nkangi Disan (92400198026)**.

InsightLab is a small AI web app. You can check the mood of a sentence (typed or spoken), detect the scene type of a photo, look at model statistics, and manage every saved result.

- **Frontend:** React 19, Vite, React Router, Axios, Chart.js
- **Backend:** Flask 3.1 REST API, flask-cors, gunicorn
- **Models:** VADER for text sentiment, a Pillow colour-feature baseline for images
- **Database:** MongoDB Atlas (database `insightlab`, collection `predictions`)

## Pages
| Page | Experiments | Purpose |
|---|---|---|
| Overview | 7 | Stat cards, daily activity chart, mood doughnut, scene bar chart, confusion matrix |
| Text Mood | 5, 6, 9 | Sentence or voice input, scored by VADER in Flask |
| Image Scene | 8 | Photo upload with FormData, checked and classified by Pillow |
| Records | 10 | Read, filter, fix a label (update) and remove (delete) |

## REST API
| Method | Path | Notes |
|---|---|---|
| GET | /api/health | API and database status |
| POST | /api/sentiment | JSON body `{ "text": "...", "source": "typed" }` |
| POST | /api/classify | multipart field `image` (JPG, PNG or WEBP, 5 MB max) |
| GET | /api/predictions | optional `type` and `limit` |
| PATCH | /api/predictions/:id | `{ "label": "negative" }` |
| DELETE | /api/predictions/:id | removes one record |
| GET | /api/stats | totals, 7-day activity, accuracy, F1, confusion matrix |

## Running it on Windows
Needs Python 3.12 or newer, Node.js 20 or newer and a MongoDB Atlas cluster.

0. In Atlas, copy the connection string (Connect > Drivers, password filled in) and run `0_set_mongo_uri.bat`. It writes `backend\.env`, which is not committed.
1. `1_setup.bat` creates the Python virtual environment and installs the npm packages.
2. `2_start_backend.bat` starts Flask on http://127.0.0.1:5001 and opens the React dev server on http://localhost:5174 in a second window (Vite forwards `/api` to Flask)
3. `3_start_frontend.bat` starts only the React dev server, if Flask is already running
4. `5_publish.bat` pushes to GitHub and deploys to Vercel

## Docker (Experiment 11)
`docker compose up --build` starts MongoDB, the API on port 5000 and the built site on port 8080.

## Deployment (Experiment 12)
Both parts run on Vercel and the data stays in MongoDB Atlas.
- API: the `backend` folder is a Vercel Python project (Flask is detected from `app.py`). Variables: `MONGO_URI`, `DB_NAME`, `FRONTEND_ORIGIN`.
- Website: the `frontend` folder is a Vercel Vite project, built with `VITE_API_URL=https://<api>.vercel.app/api`.
- `5_publish.bat` does the whole release from Windows: GitHub sign-in with the GitHub CLI, repository creation and push, Vercel sign-in, environment variables, and both production deployments.
