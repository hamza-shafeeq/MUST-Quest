# Directive

How this tool was built with AI, written so someone else can repeat it.

## AI tool used

- Claude (Claude Fable 5.2) in the Claude chat app, with web search on.
- The chat could not run code or create files. Everything was run on my
  own machine (Node 20 or newer), and I pasted results back.

## The instructions I gave, in order

Spelling is tidied; the meaning is unchanged.

1. I pasted the full Quest brief, then wrote:

   > React to this quest description and suggest the task I should work
   > on. But I really want to work on task B, the attendance system.
   > First search the web for existing attendance systems and their
   > flaws, and say what we are fixing and how. After that, work on task
   > B only. Start with the sample data, then add the acceptance data,
   > and then do the coding. Do this in Next.js and Node.js.

   The AI gave: its view of the three tasks, a table of existing tools
   and their gaps with sources, a sample-data generator with 10 planted
   problems and 7 look-alikes, the acceptance targets as numbers, and
   the code.

2. > Give me the full code as a zip file.

   The AI could not create files. It gave one script, `setup.mjs`, that
   writes the project folder and the zip when run locally.

3. I ran `node setup.mjs`, `npm install` and `npm run eval`, then pasted
   the scorecard output back with no other text. The AI compared it with
   its prediction and listed what was still open.

4. > What do Confirmed and Dismissed mean in the UI?

   The AI explained: Confirmed means the flag needs follow-up, Dismissed
   means the record is fine, and neither sends or changes anything.

5. > The code is working as anticipated, but the UI is very basic. Give
   > it proper attendance-system branding and colour.

   The AI gave `add-branding.mjs`: a placeholder brand name, a colour
   for each flag group, a calendar of flagged days, and buttons that say
   what each decision means.