const VALUES = [
  {
    icon: '🌿',
    title: 'Native ingredients',
    text: 'We source the authentic staples every household kitchen cabinet needs, so the tastes you grew up with never fade.',
  },
  {
    icon: '🧺',
    title: 'Curated inventory',
    text: 'Browse and choose from a hand-picked range of groceries, grains, spices, and everyday essentials.',
  },
  {
    icon: '🚪',
    title: 'Door delivery',
    text: 'Once you place an order, we take care of the rest -- your items are packed and delivered right to your door.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-900">About MintPlus</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        MintPlus is built to enable retail sales for the items marketed by <b>Vibhav Enterprise Solutions</b>. Our
        app helps customers identify the native ingredients for their household kitchen cabinets, ensuring that the
        native tastes linger in everyone's taste buds.
      </p>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        MintPlus lets you choose the items you need from our inventory, and we take care of getting them to your
        door.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {VALUES.map((value) => (
          <div key={value.title} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-3xl">{value.icon}</div>
            <h2 className="mt-3 font-semibold text-slate-900">{value.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{value.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
