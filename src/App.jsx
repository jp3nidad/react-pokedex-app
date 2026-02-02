import { useEffect, useMemo, useState } from 'react'

const formatId = (id) => `#${String(id).padStart(3, '0')}`

const typeClassMap = {
  fire: 'bg-orange-400/30 text-orange-50',
  water: 'bg-sky-400/30 text-sky-50',
  grass: 'bg-emerald-400/30 text-emerald-50',
  electric: 'bg-yellow-300/40 text-yellow-50',
  psychic: 'bg-pink-400/40 text-pink-50',
  ice: 'bg-cyan-200/40 text-cyan-50',
  dragon: 'bg-indigo-400/40 text-indigo-50',
  dark: 'bg-slate-500/40 text-slate-50',
  fairy: 'bg-rose-200/50 text-rose-50',
  ground: 'bg-amber-500/40 text-amber-50',
  rock: 'bg-stone-400/40 text-stone-50',
  bug: 'bg-lime-400/40 text-lime-50',
  poison: 'bg-purple-400/40 text-purple-50',
  fighting: 'bg-red-400/40 text-red-50',
  ghost: 'bg-violet-400/40 text-violet-50',
  steel: 'bg-slate-400/40 text-slate-50',
  flying: 'bg-sky-300/40 text-sky-50',
  normal: 'bg-zinc-300/30 text-zinc-50',
}

const getTypeClass = (type) =>
  typeClassMap[type] || 'bg-white/10 text-white'

function App() {
  const [pokemon, setPokemon] = useState([])
  const [types, setTypes] = useState([])
  const [query, setQuery] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [selectedPokemon, setSelectedPokemon] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const loadTypes = async () => {
      try {
        const response = await fetch('https://pokeapi.co/api/v2/type', {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Failed to load types')
        const data = await response.json()
        setTypes(data.results.map((item) => item.name))
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Unable to load types. Try again in a moment.')
        }
      }
    }
    loadTypes()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const loadPokemon = async () => {
      setIsLoading(true)
      setError('')
      try {
        const countResponse = await fetch(
          'https://pokeapi.co/api/v2/pokemon?limit=1&offset=0',
          { signal: controller.signal },
        )
        if (!countResponse.ok) throw new Error('Failed to load Pokémon count')
        const countData = await countResponse.json()

        const listResponse = await fetch(
          `https://pokeapi.co/api/v2/pokemon?limit=${countData.count}&offset=0`,
          { signal: controller.signal },
        )
        if (!listResponse.ok) throw new Error('Failed to load Pokémon list')
        const listData = await listResponse.json()

        const chunkSize = 40
        for (let i = 0; i < listData.results.length; i += chunkSize) {
          const chunk = listData.results.slice(i, i + chunkSize)
          const detailList = await Promise.all(
            chunk.map(async (item) => {
              const detailResponse = await fetch(item.url, {
                signal: controller.signal,
              })
              if (!detailResponse.ok) {
                throw new Error('Failed to load Pokémon details')
              }
              const details = await detailResponse.json()
              return {
                id: details.id,
                name: details.name,
                height: details.height,
                weight: details.weight,
                stats: details.stats,
                types: details.types.map((typeEntry) => typeEntry.type.name),
                image:
                  details.sprites.other?.['official-artwork']?.front_default ||
                  details.sprites.front_default,
              }
            }),
          )
          setPokemon((prev) => {
            const merged = [...prev, ...detailList]
            const unique = new Map(merged.map((item) => [item.id, item]))
            return Array.from(unique.values()).sort((a, b) => a.id - b.id)
          })
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Unable to load Pokémon. Try again in a moment.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }
    loadPokemon()
    return () => controller.abort()
  }, [])

  const filteredPokemon = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return pokemon.filter((entry) => {
      const matchesQuery =
        !normalizedQuery ||
        entry.name.toLowerCase().includes(normalizedQuery) ||
        String(entry.id).includes(normalizedQuery)
      const matchesType =
        selectedType === 'all' || entry.types.includes(selectedType)
      return matchesQuery && matchesType
    })
  }, [pokemon, query, selectedType])

  return (
    <div className="flex flex-col gap-8 px-6 pb-12 pt-10 md:px-10 lg:px-12">
      <header className="flex flex-col gap-6">
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.2em] text-white/70">
            February 2, 2026
          </p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
            My Pokédex
          </h1>
          <p className="mt-2 max-w-xl text-white/70">
            Explore Pokémon, filter by type, and build your own collection.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          <label className="flex flex-col gap-2 text-sm text-white/70">
            <span>Search</span>
            <input
              type="search"
              placeholder="Name or #"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-white/40"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-white/70">
            <span>Type</span>
            <select
              value={selectedType}
              onChange={(event) => setSelectedType(event.target.value)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-white/40"
            >
              <option value="all">All types</option>
              {types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <button
            className="h-11 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-white/50"
            type="button"
            onClick={() => {
              setQuery('')
              setSelectedType('all')
            }}
          >
            Clear filters
          </button>
        </div>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-400/60 bg-red-500/20 px-4 py-3 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      <main className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
        <section className="grid gap-5 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
          {filteredPokemon.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="flex min-h-[220px] flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-left transition hover:-translate-y-1 hover:border-white/30"
              onClick={() => setSelectedPokemon(entry)}
            >
              <div className="flex flex-col gap-1">
                <span className="w-fit rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
                  {formatId(entry.id)}
                </span>
                <h2 className="text-lg font-semibold capitalize">
                  {entry.name}
                </h2>
              </div>
              <div className="grid min-h-[140px] place-items-center">
                {entry.image ? (
                  <img
                    src={entry.image}
                    alt={entry.name}
                    loading="lazy"
                    className="w-[140px] drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-2xl bg-white/10" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {entry.types.map((type) => (
                  <span
                    key={`${entry.id}-${type}`}
                    className={`rounded-full px-3 py-1 text-xs capitalize ${getTypeClass(type)}`}
                  >
                    {type}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </section>

        <aside className="sticky top-8 rounded-3xl border border-white/10 bg-white/10 p-6">
          {selectedPokemon ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="w-fit rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/70">
                    {formatId(selectedPokemon.id)}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold capitalize">
                    {selectedPokemon.name}
                  </h3>
                </div>
                <button
                  className="h-10 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-white/50"
                  type="button"
                  onClick={() => setSelectedPokemon(null)}
                >
                  Close
                </button>
              </div>
              <div className="grid min-h-[160px] place-items-center">
                {selectedPokemon.image ? (
                  <img
                    src={selectedPokemon.image}
                    alt={selectedPokemon.name}
                    className="w-[160px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-2xl bg-white/10" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedPokemon.types.map((type) => (
                  <span
                    key={`panel-${type}`}
                    className={`rounded-full px-3 py-1 text-xs capitalize ${getTypeClass(type)}`}
                  >
                    {type}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[0.7rem] uppercase tracking-[0.1em] text-white/60">
                    Height
                  </span>
                  <strong className="mt-1 block text-lg">
                    {selectedPokemon.height}
                  </strong>
                </div>
                <div>
                  <span className="text-[0.7rem] uppercase tracking-[0.1em] text-white/60">
                    Weight
                  </span>
                  <strong className="mt-1 block text-lg">
                    {selectedPokemon.weight}
                  </strong>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {selectedPokemon.stats.map((stat) => (
                  <div
                    key={stat.stat.name}
                    className="grid grid-cols-[110px_1fr_40px] items-center gap-2 text-xs"
                  >
                    <span className="capitalize text-white/70">
                      {stat.stat.name.replace('-', ' ')}
                    </span>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-300 to-cyan-500"
                        style={{ width: `${Math.min(stat.base_stat, 160)}px` }}
                      />
                    </div>
                    <strong>{stat.base_stat}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center text-white/70">
              <h3 className="text-lg font-semibold text-white">
                Select a Pokémon
              </h3>
              <p className="mt-2 text-sm">
                Pick a card to see detailed stats and artwork.
              </p>
            </div>
          )}
        </aside>
      </main>

      <div className="flex flex-col items-center gap-2 text-xs text-white/60">
        {isLoading ? <p>Loading every Pokémon...</p> : null}
        <p>Powered by PokéAPI</p>
      </div>
    </div>
  )
}

export default App
