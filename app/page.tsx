import IsraelMap from './components/IsraelMap'

export default function Home() {
  return (
    <main style={{ padding: '40px', fontFamily: 'system-ui' }}>
      <h1 style={{ fontSize: '48px', fontWeight: 'bold' }}>
        Stay Safe
      </h1>

      <p style={{ marginTop: '10px', fontSize: '20px' }}>
        Map of your loved ones around the world
      </p>

      <div style={{ marginTop: '24px' }}>
        <IsraelMap />
      </div>

      <div style={{ marginTop: '30px' }}>
        <button style={{ padding: '12px 20px', fontSize: '16px' }}>
          Add Loved One
        </button>
      </div>
    </main>
  )
}