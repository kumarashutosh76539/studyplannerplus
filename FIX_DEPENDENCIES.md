# Fix Deprecated Dependencies (Optional)

## ⚠️ Deprecated Warnings During Install

These are just **warnings**, not errors. Your app will work fine. But if you want to fix them:

---

## 1. three-mesh-bvh (Three.js compatibility)

**Warning:**
```
three-mesh-bvh@0.7.8: Deprecated due to three.js version incompatibility
```

**Fix (Optional):**
```bash
npm install three-mesh-bvh@0.8.0
```

**Why:** Three.js version mismatch. Only fix if you're actually using 3D components.

---

## 2. recharts (Charts library)

**Warning:**
```
recharts@2.15.4: 1.x and 2.x branches no longer active
```

**Fix (Breaking Changes):**
```bash
npm install recharts@3
```

**Warning:** Version 3 has breaking changes. Read migration guide first:
https://github.com/recharts/recharts/wiki/3.0-migration-guide

---

## 3. eslint (Code linting)

**Warning:**
```
eslint@9.39.5: This version is no longer supported
```

**Fix:**
```bash
npm install eslint@latest
```

**Note:** May require config changes in `eslint.config.js`

---

## ✅ Recommended Action

**Don't fix these now.** They are warnings, not blocking issues. 

Your architecture is correct per AGENTS.md rules. Focus on:
1. Running the server (`start-dev.bat`)
2. Testing features
3. Building actual functionality

Update dependencies during a maintenance cycle, not during active development.

---

## 🔧 If You Still Want to Update All

```bash
# Check what's outdated
npm outdated

# Update all (carefully)
npm update

# Or update individually
npm install package-name@latest
```

**Always test after updating!** Dependencies can introduce breaking changes.
