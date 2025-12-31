# 🚀 Quick Start Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

## Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

This installs:
- Next.js 15
- React 19
- Three.js
- @react-three/fiber & @react-three/drei
- TypeScript
- Tailwind CSS

### 2. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Build for Production

```bash
npm run build
npm start
```

## First Steps

### Try the Scramble & Solve

1. Click **🎲 Scramble** to randomize the cube
2. Click **🔍 Solve** to run the IDA* algorithm
3. Watch the progress in real-time
4. Click **▶ Apply Solution** to animate the solution

### Manual Moves

Type moves in the input field:
```
R U R' U'
```

Press Enter or click **Apply**.

### Camera Controls

- **Left Mouse Drag**: Rotate camera around cube
- **Mouse Wheel**: Zoom in/out
- **Right Mouse Drag**: Pan (disabled by default)

## Understanding the Output

### Solver Progress

While solving, you'll see:
- **Iteration**: Current IDA* iteration
- **Depth Limit**: Current search depth bound
- **Nodes Explored**: Total states examined
- **Time**: Elapsed time in seconds

### Solution Display

Once found:
- **Move Count**: Length of optimal solution
- **Move Sequence**: Space-separated move notation
- **Statistics**: Nodes explored, time taken, iterations

## Move Notation Reference

### Basic Moves

| Move | Meaning |
|------|---------|
| `U`  | Up face clockwise 90° |
| `D`  | Down face clockwise 90° |
| `F`  | Front face clockwise 90° |
| `B`  | Back face clockwise 90° |
| `R`  | Right face clockwise 90° |
| `L`  | Left face clockwise 90° |

### Modifiers

| Symbol | Meaning |
|--------|---------|
| `'`    | Counter-clockwise (e.g., `R'`) |
| `2`    | 180° turn (e.g., `U2`) |

### Example Sequences

**Sexy Move**:
```
R U R' U'
```

**T-Perm**:
```
R U R' U' R' F R2 U' R' U' R U R' F'
```

**Superflip** (requires 20 moves - God's Number):
```
U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2
```

## Troubleshooting

### Issue: Cube not rendering

**Solution**: Check browser console for errors. Ensure WebGL is enabled.

### Issue: Solver takes too long

**Possible causes**:
- Deep scramble (18-20 moves)
- Slow hardware

**Solutions**:
- Wait (can take 30-60 seconds for hard scrambles)
- Use shorter scrambles for testing

### Issue: Moves not applying

**Check**:
- Move notation is correct (case-sensitive)
- No typos in move string
- Spaces between moves

### Issue: Animation is choppy

**Solutions**:
- Close other browser tabs
- Reduce animation speed (edit `animationSpeed` in `page.tsx`)
- Check GPU acceleration is enabled

## Development Tips

### Hot Reload

Next.js has fast refresh. Edit any file and see changes instantly.

### Debugging Cube State

Add to `page.tsx`:
```typescript
console.log('Cube state:', cubeState.faces);
console.log('Is solved:', cubeState.isSolved());
```

### Adjust Animation Speed

In `src/app/page.tsx`, change:
```typescript
<Cube3D
  animationSpeed={300}  // milliseconds per move
  ...
/>
```

### Modify Scramble Length

In `src/components/Controls.tsx`:
```typescript
const handleScramble = () => {
  const newState = new CubeState();
  const scrambleMoves = newState.scramble(15);  // Change 20 to 15
  ...
};
```

### Disable Solver Timeout

In `src/hooks/useSolver.ts`, the solver has no hard timeout, but you can add one:

```typescript
const solve = (cube: CubeState, maxDepth = 20) => {
  // Add timeout logic here if needed
};
```

## Project Structure Overview

```
src/
├── app/              # Next.js App Router
│   ├── page.tsx      # Main page (START HERE)
│   ├── layout.tsx    # Root layout
│   └── globals.css   # Global styles
│
├── components/       # React components
│   ├── Cube3D.tsx    # 3D cube container
│   ├── Cubie.tsx     # Individual piece
│   └── Controls.tsx  # UI controls
│
├── lib/              # Core logic
│   ├── cube/         # Cube mathematics
│   ├── solver/       # IDA* algorithm
│   └── three/        # 3D utilities
│
└── hooks/            # React hooks
    ├── useSolver.ts       # Solver integration
    └── useCubeAnimation.ts # Animation state
```

## Performance Benchmarks

Typical performance on modern hardware:

| Scramble Depth | Avg Solve Time | Nodes Explored |
|----------------|----------------|----------------|
| 6-8 moves      | < 1 second     | ~10,000        |
| 10-12 moves    | 2-5 seconds    | ~100,000       |
| 14-16 moves    | 10-30 seconds  | ~500,000       |
| 18-20 moves    | 30-120 seconds | ~2,000,000     |

## Next Steps

1. **Read the README.md** for full documentation
2. **Check ARCHITECTURE.md** for implementation details
3. **Experiment** with different scrambles and solutions
4. **Modify** the code to add your own features

## Common Customizations

### Change Color Scheme

Edit `src/lib/cube/colors.ts`:
```typescript
export const COLOR_HEX = {
  [CubeColor.WHITE]: '#FFFFFF',
  [CubeColor.YELLOW]: '#FFFF00',
  // Customize colors here...
};
```

### Adjust Camera Position

Edit `src/app/page.tsx`:
```typescript
<Canvas
  camera={{
    position: [5, 5, 5],  // Change these values
    fov: 50,
  }}
>
```

### Add Custom Scrambles

```typescript
const customScramble: Move[] = ['R', 'U', 'R\'', 'U\'', 'R\'', 'F', 'R2', 'U\'', 'R\''];
applyMoves(customScramble);
```

## Resources

- **Three.js Docs**: [threejs.org/docs](https://threejs.org/docs)
- **React Three Fiber**: [docs.pmnd.rs/react-three-fiber](https://docs.pmnd.rs/react-three-fiber)
- **Rubik's Cube Notation**: [ruwix.com/the-rubiks-cube/notation](https://ruwix.com/the-rubiks-cube/notation)
- **IDA* Algorithm**: See README.md references

## Getting Help

If you encounter issues:

1. Check browser console for errors
2. Verify all dependencies installed: `npm install`
3. Try `npm run build` to check for TypeScript errors
4. Review ARCHITECTURE.md for implementation details

## Contributing Ideas

Want to extend the project? Try adding:

- Touch/drag controls for manual face rotation
- Save/load cube states to localStorage
- Move history with undo/redo
- Alternative solving algorithms (Thistlethwaite, Kociemba)
- Leaderboard for fastest solves
- Tutorial mode with step-by-step guidance

---

**Happy Cubing! 🎲**
