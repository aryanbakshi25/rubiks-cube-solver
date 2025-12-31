# 🏗️ Architecture Deep Dive

## 3D Rotation System - Complete Explanation

### Problem Statement

How do we rotate a group of cubies (e.g., the right face) in 3D space while maintaining:
1. Smooth visual animation
2. Correct final positions
3. Synchronization with mathematical state

### Solution: Parent-Rotate-Reparent Pattern

#### Step 1: Identify Affected Cubies

Each move affects 9 cubies (one face). We filter cubies by their **logical position**:

```typescript
// For R move (right face):
filter: (pos: CubiePosition) => pos.x === 1

// For U move (top face):
filter: (pos: CubiePosition) => pos.y === 1
```

**Logical Position**: The cubie's position in cube-space, not world-space. This remains consistent throughout animations.

#### Step 2: Create Rotation Group

We create a `THREE.Group` that will act as the rotation pivot:

```typescript
const rotatingGroup = new THREE.Group();
rotatingGroup.position.set(0, 0, 0);  // At cube center
```

#### Step 3: Parent Cubies to Group

Before animation starts, we **re-parent** the 9 affected cubies from the main scene to the rotation group:

```typescript
cubieRefs.current.forEach((cubieGroup, key) => {
  const logicalPos = logicalPositions.current.get(key);

  if (spec.filter(logicalPos)) {
    // This cubie is affected by the rotation
    // Move it to the rotating group
    rotatingGroup.add(cubieGroup);
  }
});
```

**Critical**: The cubie's **world position doesn't change** during re-parenting. Three.js maintains the world transformation.

#### Step 4: Animate the Rotation Group

We rotate the entire group using an Euler rotation:

```typescript
useFrame(() => {
  const currentAngle = spec.angle * progress;

  if (spec.axis === 'x') {
    rotatingGroup.rotation.x = currentAngle;
  } else if (spec.axis === 'y') {
    rotatingGroup.rotation.y = currentAngle;
  } else {
    rotatingGroup.rotation.z = currentAngle;
  }
});
```

**Progress** is eased from 0 to 1 using:

$$
\text{easeInOutCubic}(t) = \begin{cases}
4t^3 & \text{if } t < 0.5 \\
1 - \frac{(-2t + 2)^3}{2} & \text{if } t \geq 0.5
\end{cases}
$$

This creates smooth acceleration and deceleration.

#### Step 5: Re-parent with New Positions

When animation completes (progress = 1), we:

1. **Calculate new logical position**:
   ```typescript
   const newPos = rotatePosition(oldPos, spec.axis, spec.angle);
   ```

2. **Update cubie's world position**:
   ```typescript
   cubieGroup.position.set(newPos.x, newPos.y, newPos.z);
   ```

3. **Re-parent back to main group**:
   ```typescript
   mainGroup.add(cubieGroup);
   ```

4. **Reset rotation group**:
   ```typescript
   rotatingGroup.rotation.set(0, 0, 0);
   ```

### Rotation Position Math

The `rotatePosition` function applies matrix transformations:

```typescript
function rotatePosition(
  pos: CubiePosition,
  axis: 'x' | 'y' | 'z',
  angle: number
): CubiePosition {
  const vec = new THREE.Vector3(pos.x, pos.y, pos.z);
  const matrix = new THREE.Matrix4();

  if (axis === 'x') {
    matrix.makeRotationX(angle);
  } else if (axis === 'y') {
    matrix.makeRotationY(angle);
  } else {
    matrix.makeRotationZ(angle);
  }

  vec.applyMatrix4(matrix);

  // Round to nearest integer
  return {
    x: Math.round(vec.x) as -1 | 0 | 1,
    y: Math.round(vec.y) as -1 | 0 | 1,
    z: Math.round(vec.z) as -1 | 0 | 1,
  };
}
```

**Example**: R move (90° around X-axis)

Position $(1, 1, 1)$ rotates to:

$$
\begin{bmatrix}
1 & 0 & 0 \\
0 & \cos(90°) & -\sin(90°) \\
0 & \sin(90°) & \cos(90°)
\end{bmatrix}
\begin{bmatrix}
1 \\
1 \\
1
\end{bmatrix}
=
\begin{bmatrix}
1 \\
-1 \\
1
\end{bmatrix}
$$

Result: $(1, 1, 1) \rightarrow (1, -1, 1)$

## State Synchronization System

### Two Representations

1. **Mathematical State** (`CubeState`):
   - 6 faces × 9 stickers = 54 color values
   - Face-based indexing
   - Used by solver

2. **Visual State** (Three.js):
   - 27 cubie meshes
   - Position-based indexing
   - Used for rendering

### Synchronization Flow

```
User Action (e.g., "Apply R move")
        ↓
Mathematical State
  cubeState.applyMove('R')
        ↓
  Update face arrays
        ↓
Visual State
  queueMoves(['R'])
        ↓
 Animation System
  Rotate cubies in 3D
        ↓
 On Complete
  Verify sync
```

### Face-to-3D Mapping

Each sticker on a face maps to a cubie at a specific 3D position.

**Face Coordinate System**:
```
Face grid (U, D, F, B, R, L):
  0  1  2
  3  4  5
  6  7  8
```

**3D Coordinate System**:
```
Position: (x, y, z) where each ∈ {-1, 0, 1}
```

**Mapping Function**:

```typescript
function getStickerColors(cube: CubeState, pos: CubiePosition) {
  const stickers = {};

  // Top face (y = 1)
  if (pos.y === 1) {
    const u = pos.x;      // -1, 0, 1 → columns
    const v = -pos.z;     // -1, 0, 1 → rows
    const index = (1 - v) * 3 + (u + 1);
    stickers.top = cube.faces[Face.U][index];
  }

  // Similar for other 5 faces...

  return stickers;
}
```

**Example**: Cubie at $(1, 1, -1)$ (top-right-back corner)

Has 3 visible stickers:
- **Top** (y=1): From U face, position 2
- **Right** (x=1): From R face, position 2
- **Back** (z=-1): From B face, position 0

### Verification

After every move, we can verify synchronization:

```typescript
function verifySynchronization(cubeState: CubeState, cubies: Cubie[]) {
  cubies.forEach(cubie => {
    const expectedStickers = getStickerColors(cubeState, cubie.position);
    const actualStickers = cubie.stickers;

    assert(deepEqual(expectedStickers, actualStickers));
  });
}
```

## Animation Queue System

### Queue Architecture

```typescript
interface AnimationState {
  currentAnimation: RotationAnimation | null;
  queue: Move[];
}
```

### State Machine

```
┌─────────────┐
│    IDLE     │ ← currentAnimation = null, queue = []
└──────┬──────┘
       │ queueMoves(['R', 'U', 'R''])
       ↓
┌─────────────┐
│  ANIMATING  │ ← currentAnimation = {move: 'R', progress: 0.5}
│             │   queue = ['U', 'R'']
└──────┬──────┘
       │ progress reaches 1.0
       ↓
┌─────────────┐
│ COMPLETING  │ ← Apply transformations, update state
└──────┬──────┘
       │
       ↓
┌─────────────┐
│    NEXT     │ ← Pop next move from queue
└─────────────┘
```

### Frame Update Loop

```typescript
useEffect(() => {
  const animate = (timestamp: number) => {
    setAnimationState(prev => {
      // Start next animation if idle
      if (!prev.currentAnimation && prev.queue.length > 0) {
        const [nextMove, ...rest] = prev.queue;
        return {
          currentAnimation: {
            move: nextMove,
            progress: 0,
            spec: getRotationSpec(nextMove)
          },
          queue: rest
        };
      }

      // Update current animation
      if (prev.currentAnimation) {
        const elapsed = timestamp - startTime;
        const rawProgress = elapsed / animationSpeed;
        const easedProgress = easeInOutCubic(rawProgress);

        if (rawProgress >= 1) {
          // Complete
          return {
            currentAnimation: null,
            queue: prev.queue
          };
        }

        return {
          currentAnimation: {
            ...prev.currentAnimation,
            progress: easedProgress
          },
          queue: prev.queue
        };
      }

      return prev;
    });

    animationRef.current = requestAnimationFrame(animate);
  };

  animationRef.current = requestAnimationFrame(animate);

  return () => cancelAnimationFrame(animationRef.current);
}, [animationSpeed]);
```

## Web Worker Communication

### Message Protocol

**Main Thread → Worker**:
```typescript
{
  type: 'SOLVE',
  faces: [[...], [...], ...],  // 6 face arrays
  maxDepth: 20
}
```

**Worker → Main Thread**:

Progress Update:
```typescript
{
  type: 'PROGRESS',
  progress: {
    iteration: 5,
    depthLimit: 12,
    nodesExplored: 145823,
    timeMs: 3421
  }
}
```

Solution:
```typescript
{
  type: 'SOLUTION',
  solution: ['R', 'U', 'R'', ...],
  nodesExplored: 523841,
  timeMs: 12453,
  iterations: 8
}
```

### Worker Lifecycle

```typescript
useEffect(() => {
  // Create worker
  const worker = new Worker(workerUrl);

  // Set up message handler
  worker.onmessage = (event) => {
    handleWorkerMessage(event.data);
  };

  // Cleanup
  return () => {
    worker.terminate();
  };
}, []);
```

## Performance Optimizations

### 1. Memoization

```typescript
const cubies = useMemo(() => {
  return cubiePositions.map(pos => {
    const stickers = getStickerColors(cubeState, pos);
    return <Cubie position={pos} stickers={stickers} />;
  });
}, [cubeState, cubiePositions]);
```

Only re-render when `cubeState` changes.

### 2. Ref-based Updates

```typescript
const logicalPositions = useRef<Map<string, CubiePosition>>(initialMap);
```

Use refs for values that update frequently but don't need to trigger re-renders.

### 3. Frame Throttling

```typescript
useFrame(() => {
  // Only update if animation active
  if (!currentAnimation) return;

  // Update rotation
  rotatingGroup.rotation.copy(currentRotation);
});
```

### 4. Web Worker Offloading

- Solver runs in separate thread
- Main thread handles 60 FPS rendering
- No jank during heavy computation

## Error Handling

### Invalid Move Detection

```typescript
try {
  const moves = parseMoveString(input);
  cubeState.applyMoves(moves);
} catch (error) {
  console.error('Invalid move notation:', error);
  alert('Please use valid notation: U D F B R L (with \' or 2)');
}
```

### Animation Interruption

```typescript
const clearAnimations = useCallback(() => {
  if (animationRef.current) {
    cancelAnimationFrame(animationRef.current);
  }
  setAnimationState({
    currentAnimation: null,
    queue: []
  });
}, []);
```

### Worker Failure

```typescript
worker.onerror = (error) => {
  console.error('Worker error:', error);
  setState(prev => ({
    ...prev,
    issolving: false,
    error: 'Solver failed: ' + error.message
  }));
};
```

## Testing Strategy

### Unit Tests

```typescript
describe('CubeState', () => {
  it('should apply R move correctly', () => {
    const cube = new CubeState();
    cube.applyMove('R');

    expect(cube.faces[Face.F][2]).toBe(CubeColor.YELLOW);
    expect(cube.faces[Face.U][2]).toBe(CubeColor.GREEN);
  });
});
```

### Integration Tests

```typescript
describe('State Synchronization', () => {
  it('should keep 3D and math state in sync', () => {
    const cube = new CubeState();
    cube.applyMove('R');

    const cubies = getCubiesFromState(cube);
    const position = { x: 1, y: 1, z: 1 };
    const stickers = getStickerColors(cube, position);

    expect(stickers.top).toBe(CubeColor.WHITE);
    expect(stickers.right).toBe(CubeColor.RED);
  });
});
```

## Debugging Tips

### Visualize Logical Positions

```typescript
cubieRefs.current.forEach((cubie, key) => {
  const logicalPos = logicalPositions.current.get(key);
  console.log(`Cubie ${key}: logical=${JSON.stringify(logicalPos)},
               world=${cubie.position.toArray()}`);
});
```

### Track Animation State

```typescript
console.log({
  currentMove: currentAnimation?.move,
  progress: currentAnimation?.progress,
  queueLength: queue.length,
  isAnimating: currentAnimation !== null
});
```

### Verify Cube State

```typescript
console.table(cubeState.faces.map((face, i) => ({
  face: ['U', 'D', 'F', 'B', 'R', 'L'][i],
  colors: face.map(c => COLOR_NAMES[c]).join(' ')
})));
```

---

This architecture ensures:
- ✅ **Correctness**: Math state always matches visual state
- ✅ **Performance**: 60 FPS animations, non-blocking solver
- ✅ **Maintainability**: Clear separation of concerns
- ✅ **Extensibility**: Easy to add new features
