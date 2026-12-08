# Pokédex

Search every Pokémon, watch its base stats draw in as you scroll, compare it with another, build a team and see what it is weak to, or take the silhouette quiz.

Live at https://pokedex.godofshinobi.dev

## What it does

- **Browse and search** 1,025 Pokémon by name or number. The type bar charts how many Pokémon have each type and doubles as the filter.
- **Spotlight** a featured Pokémon that retints the whole page to its type.
- **Profile pages** with a scroll-driven stat hexagon, a damage-taken chart, evolutions with their requirements, moves by level, a shiny toggle and the Pokémon's cry.
- **Team builder** for up to six Pokémon, with average stats and a team weakness chart.
- **Who's that Pokémon?** quiz with a streak counter.

## Stack

Vite, React 19 and TypeScript with plain CSS. GSAP ScrollTrigger drives the scroll story, and tsParticles draws the type-themed particles. Data comes from [PokéAPI](https://pokeapi.co); results that never change are cached in `localStorage`.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # type-checks, then builds to dist/
```

## Deploy

Pushes to `master` run `.github/workflows/ci.yml`: install, type-check and build, then deploy to Netlify and smoke test the live site. Pull requests only build.

The deploy step needs one repository secret, `NETLIFY_AUTH_TOKEN` (a Netlify personal access token). Without it the workflow still builds and warns that it skipped the deploy.

Pokémon and its names belong to Nintendo, Game Freak and Creatures. This is a fan project.
