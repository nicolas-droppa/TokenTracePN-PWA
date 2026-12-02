# TokenTracePN – student kit

A small local server through which the **TokenTracePN** web app runs your lab solutions.
You write your solutions in your own editor (VS Code, PyCharm…) into files in the `labs/`
folder, and the app calls them on the net you currently have open.

The server runs only on your computer (`127.0.0.1`), so nobody else on the network can reach it...

---

## What you need

- **Python 3.10 or newer.** Check it in a terminal:
  - Linux, macOS: `python3 --version`
  - Windows: `py --version`

  If you do not have Python, download it from [python.org](https://www.python.org/downloads/).
  On Windows, tick **Add Python to PATH** during the installation.

---

## Installation (first time only)

In a terminal, go to the `student-kit` folder and run:

**Linux, macOS**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**Windows (PowerShell or Command Prompt)**
```bat
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

These commands create a virtual environment `.venv` (a private copy of the libraries for this kit only)
and install Flask into it.

---

## Starting the server

**Linux, macOS**
```bash
source .venv/bin/activate
python server.py
```

**Windows**
```bat
.venv\Scripts\activate
python server.py
```

When you see the line `Running on http://127.0.0.1:5000`, the server is running.
Keep the terminal open while you work in the app.

**Check:** open <http://127.0.0.1:5000/health> in your browser. You should see the response `{"ok": true, ...}`.

The app then shows the server status in the lab panel.

> **Chrome and Firefox** may ask on the first connection whether the page may access devices
> on your local network. Click **Allow**, otherwise the app cannot connect to the server.

> **Chrome and Firefox** blocked the connection (you clicked **"Block"**) click the icon left of the address bar -> site settings -> allow **Local network access**, then reload the page

---

## Stopping the server

In the terminal where the server runs, press **Ctrl + C**. Then you can close the terminal.

Next time you only need the **Starting the server** part, the installation is not repeated.

---

## Where to write your solutions

Write each solution into its own file in the `labs/` folder, one file per lab.
The exact file name, the function to write and where to save it are always on the **Technical** tab
of the corresponding lab in the app.

After you save a file, there is no need to restart the server: the next run from the app uses the new version.

---
