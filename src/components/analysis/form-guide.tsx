import { cn } from "@/lib/utils";

type FormGuideProps = {
  form: string; // e.g., "W-D-L-W-W"
};

const FormGuide = ({ form }: FormGuideProps) => {
  const results = form.split('-').slice(0, 5); // Take last 5

  const getResultClass = (result: string) => {
    switch (result) {
      case 'W':
        return 'bg-green-500/80 border-green-400';
      case 'D':
        return 'bg-yellow-500/80 border-yellow-400';
      case 'L':
        return 'bg-red-500/80 border-red-400';
      default:
        return 'bg-muted border-border';
    }
  };

  return (
    <div className="flex gap-2">
      {results.map((result, index) => (
        <div
          key={index}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold text-white',
            getResultClass(result)
          )}
          title={result === 'W' ? 'Win' : result === 'D' ? 'Draw' : 'Loss'}
        >
          {result}
        </div>
      ))}
    </div>
  );
};

export default FormGuide;
