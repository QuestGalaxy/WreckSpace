# WreckSpace · Cosmic Arcade

[Play in your browser](https://wreckspace-arcade.vercel.app/) · [Fight the Honey Titan](https://wreckspace-arcade.vercel.app/#titan) · [Source and controls](cosmic/) · [ISC license](LICENSE)

Fly through floating islands, break open voxel asteroids and bring your cargo back to Sunset Port. Play a Classic run, chart your own course in Free Flight or follow Mira’s signal across ten story chapters. Each chapter ends with a three-phase boss fight.

![The Honey Titan launching a rockfall attack in the mobile game](docs/honey-titan.png)

## Run the current game

Use Node.js 24 and npm. The game lives in the `cosmic/` directory.

```sh
git clone https://github.com/QuestGalaxy/WreckSpace.git
cd WreckSpace/cosmic
npm ci
npm run dev
```

Open the local URL printed by Vite. For the installable build, run `npm run build` and serve `cosmic/dist/` at the root of an HTTPS site. See the [developer guide](cosmic/README.md) for testing, phone previews and third-party notices.

## Original prototype

The files at the repository root contain the earlier JavaScript prototype. It has its own dependencies, controls and [architecture notes](ARCHITECTURE.md).

<details>
<summary>Original prototype features and setup</summary>

**WreckSpace** is a high-fidelity 3D space shooter prototype built with **Three.js**. It features immersive space flight mechanics, dynamic combat systems, and a polished sci-fi user interface.

![WreckSpace Banner](public/WreckSpace.jpeg)

## 🚀 Features

### 🌌 Immersive Space Flight
- **Physics-based Movement:** Drift mechanics, momentum-based flight, and responsive controls.
- **Visual Effects:** UnrealBloom post-processing, engine trails, space dust for speed perception, and volumetric fog.
- **Dynamic Camera:** Third-person camera that reacts to acceleration and maneuvers (camera shake, FOV shifts).

### ⚔️ Advanced Combat System
- **Target Lock:** Automatic target acquisition with visual snap-on crosshairs.
- **Aim Assist:** Smart projectile guidance when locked onto targets.
- **Feedback:** Visual hit markers, screen shake, and impact particles.

### 🛸 Economy & Progression
- **Loot System:** Destroy asteroids and enemies to spawn loot.
- **Magnet Mechanic:** Loot is automatically attracted to your ship when in range (with visual "vacuum" effects).
- **Cargo Management:** Manage your ship's storage capacity and return to base to sell resources.

### 🖥️ Sci-Fi HUD (Heads-Up Display)
- **Dynamic UI:** Real-time updates for Energy (Shields), Cargo, and Credits.
- **Navigation:** "Off-screen Indicator" system for the Base Station (points you in the right direction when the destination is not visible).
- **Spaceship Selection:** Choose from different ships with unique stats (Speed, Weapon Power, Cargo).

## 🎮 Controls

| Action | Key / Input |
| :--- | :--- |
| **Pitch & Yaw** | `W`, `A`, `S`, `D` or `Arrow Keys` |
| **Roll** | `Q`, `E` |
| **Boost / Afterburner** | `Z` |
| **Strafe / Dodge** | `Shift` + `A`/`D` |
| **Fire Weapon** | `Spacebar` or `Mouse Click` |

## 🛠️ Tech Stack

- **Core Engine:** [Three.js](https://threejs.org/)
- **Post-Processing:** Three.js EffectComposer (UnrealBloomPass)
- **Language:** Vanilla JavaScript (ES6+)
- **Styling:** CSS3 (Glassmorphism, CSS Transforms, Animations)
- **Build Tool:** Vite

## 📦 Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/QuestGalaxy/WreckSpace.git
    cd WreckSpace
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the development server:**
    ```bash
    npm run dev
    ```

4.  **Open in Browser:**
    Navigate to the local URL provided by Vite (usually `http://localhost:5173`).

## 🔮 Future Roadmap

- [ ] Multiple enemy types and AI behaviors.
- [ ] Expanded upgrade system (weapons, engines, shields).
- [ ] Procedural galaxy generation.
- [ ] Multiplayer support.

---

*Built with ❤️ for space sim enthusiasts.*

</details>
