# 🌌 Dream Canvas Image Studio

An extremely premium, dark-mode glassmorphic AI Image Generator built using **FastAPI** and the **OpenAI DALL-E 3 / DALL-E 2** APIs. 

It generates beautiful, high-fidelity images based on descriptive prompts, downloads them to persistent local storage (preventing the default 1-hour link expiration), and tracks history in a local SQLite database gallery.

---

## ✨ Features

- 💎 **Vibrant Glassmorphic Aesthetics**: Modern interface with floating background blobs, blur backdrops, Outfit typography, and dynamic animations.
- ⚙️ **Dual Model Control**: Easily toggle between **DALL-E 3** (High fidelity, advanced resolution shapes, HD mode) and **DALL-E 2** (Legacy, lightweight square sizes).
- 🧩 **Smart Resolution Selector**: Supports custom aspect ratios for DALL-E 3 (1:1 square, 9:16 portrait, 16:9 landscape). Automatically reverts and scales to standard squares for DALL-E 2.
- 🔮 **Prompt crafting chips**: One-click quick preset prompt styles (Vaporwave Cyberpunk, Cozy 3D corner, Watercolor Japanese Garden, macro magical forest).
- 🔄 **Micro-interaction states**: Rotate-loading descriptive sequences during generation ("Analyzing Prompt...", "Synthesizing color spectrums...", etc.).
- 🛡️ **Zero-Credential Setup**: Supply your API key securely from the settings modal (stored strictly in your browser's local `localStorage` and never sent to third-party databases) or configure via `.env` file on the server.
- 💾 **Local Caching & History**: Downloaded images are stored in `static/generated/` and indexed in an SQLite gallery database. Inspect details via immersive lightboxes, download them, or delete them physically from the disk in one click.

---

## 🛠️ Quick Start

Follow these simple steps to run the application on your computer:

### 1. Prerequisite
Ensure you have **Python 3.8+** installed.

### 2. Setup environment & install packages
Create a virtual environment (optional but recommended) and install dependencies:

```bash
# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate      # On Windows
source venv/bin/activate   # On Linux/macOS

# Install dependencies
pip install -r requirements.txt
```

### 3. Set OpenAI API Key (Optional)
If you want the backend to authenticate globally, create or edit the `.env` file:
```env
OPENAI_API_KEY=sk-proj-yourGlobalOpenAIKeyHere
```
*Note: If left empty, you can simply click **"Configure API Key"** directly in the web browser interface!*

### 4. Run the Server
Launch the FastAPI application using `uvicorn`:

```bash
uvicorn app.main:app --reload
```

### 5. Launch the Studio!
Open your web browser and navigate to:
👉 **[http://127.0.0.1:8000](http://127.0.0.1:8000)**

---

## 📁 Repository Structure

- `app/` - Python FastAPI backend components
  - `main.py` - Core routes, static files configurations, database lifespans
  - `database.py` - Light SQLite CRUD manager (image_history table)
  - `services.py` - DALL-E API HTTP direct client & local storage downloader
  - `models.py` - Pydantic schema validation structures
- `static/` - Stunning frontend interface
  - `index.html` - Semantic UI workspace layouts, control panels, modal components
  - `css/style.css` - Theme colors, floating blurring blobs, glass cards, loading spinners
  - `js/app.js` - States, dynamic model layout configs, loading phrase rotators, history handlers
  - `generated/` - Cached persistent image files (.png format)
- `data/` - Database storage
  - `history.db` - SQLite database containing records index
