

# AI Content Caching System — Cost Optimization Plan

## The Idea

Create a shared cache layer in the database. When any user generates study material, quizzes, or mock tests, the output is stored keyed by **(exam_name + topic + subtopics + medium)**. Subsequent users requesting the same content get the cached version instantly — zero AI calls.

## How It Works

```text
User A requests Quiz for "UPSC / Indian Polity / Parliament"
  → No cache exists → Call AI → Save result to cache table → Return to user

User B requests Quiz for "UPSC / Indian Polity / Parliament"  
  → Cache HIT → Return cached result immediately (no AI call)
```

## Database Changes

**New table: `ai_content_cache`**

| Column | Type | Purpose |
|--------|------|---------|
| id | uuid (PK) | Row ID |
| content_type | text | `quiz`, `study_material`, `mock_test`, `flashcards` |
| cache_key | text (unique) | Hash of exam+topic+subtopics+medium |
| exam_name | text | For querying/admin |
| topic | text | For querying/admin |
| medium | text | english/hindi |
| content | jsonb | The full AI response |
| hit_count | integer | How many times served from cache |
| created_at | timestamptz | When generated |
| expires_at | timestamptz | Optional TTL (e.g. 30 days) |

RLS: Public SELECT for authenticated users (content is shared). INSERT/UPDATE only via service role in edge functions.

## Edge Function Changes

Each AI edge function (`generate-quiz`, `generate-study-material`, `generate-mock-test`, `generate-flashcards`) gets the same pattern:

1. Compute a deterministic `cache_key` from inputs (e.g. `SHA-256(exam+topic+subtopics+medium)` or a simple normalized string concatenation)
2. Check `ai_content_cache` for a matching, non-expired row
3. If found → increment `hit_count`, return cached content immediately
4. If not found → call AI as usual → store result in cache → return

## Cost Savings Estimate

- Most competitive exams share the same syllabus topics across thousands of users
- After the first user generates content for a topic, all subsequent users pay zero AI cost
- Expected savings: **80-95%** of AI calls eliminated for popular exams

## Additional Considerations

- **Cache expiry**: Set `expires_at` to 30 days so content stays fresh; stale entries get regenerated
- **Admin control**: Add a "Clear Cache" button in Admin panel to force regeneration
- **Study material**: Since it streams, the edge function would need to buffer the full response before caching, then return it (slight latency increase on first generation only)
- **Quiz randomization**: Cache stores 15 questions; the client can shuffle question/option order so each user still gets a varied experience
- **No impact on personalized features**: Study plans remain per-user since they depend on exam dates and schedules

## Files to Create/Modify

1. **Migration**: New `ai_content_cache` table with RLS
2. **`supabase/functions/generate-quiz/index.ts`**: Add cache check/store logic
3. **`supabase/functions/generate-study-material/index.ts`**: Add cache check/store (buffer stream for first gen)
4. **`supabase/functions/generate-mock-test/index.ts`**: Add cache check/store
5. **`supabase/functions/generate-flashcards/index.ts`**: Add cache check/store
6. **Admin panel** (optional): Cache stats view and clear button

