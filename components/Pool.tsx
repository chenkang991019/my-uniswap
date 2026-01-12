// src/components/Pool.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Pool() {
  return (
    <Card className="bg-slate-950 border-slate-800 shadow-2xl w-full max-w-[480px] mx-auto mt-20">
      <CardHeader>
        <CardTitle className="text-white flex justify-between items-center">
          <span>Liquidity Pools</span>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-500">
            <Plus className="w-4 h-4 mr-2" /> New Position
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center py-10 text-slate-400">
        <div className="text-4xl mb-4">🌊</div>
        <p>No liquidity positions found.</p>
        <p className="text-sm mt-2 text-slate-500">
          Add liquidity to earn 0.3% of all trades on this pair.
        </p>
      </CardContent>
    </Card>
  );
}
