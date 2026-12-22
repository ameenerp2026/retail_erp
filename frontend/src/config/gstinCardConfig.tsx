type StatCard = {
  id: number
  label: string
  textColor: string
}

export const GSTIN_STAT_CARDS: StatCard[] = [
  { id: 1, label: "Total GSTINs", textColor: "text-[#0B4D8C]" },
  { id: 2, label: "Verified", textColor: "text-[#22C55E]" },
  { id: 3, label: "Pending", textColor: "text-[#F59E0B]" },
  { id: 4, label: "Failed", textColor: "text-[#EF4444]" },
]

export const GST_STATE_STAT_CARDS:StatCard[]=[
    {id:1,label:"Total States",textColor:"text-[#0B4D8C]"},
    {id:2,label:"Active GSTINs",textColor:"text-[#21B6A8]"},
    {id:3,label:"IGST Enabled",textColor:"text-[#22C55E]"},
    {id:4,label:"States with SEZ",textColor:"text-[#F59E0B]"}
]
