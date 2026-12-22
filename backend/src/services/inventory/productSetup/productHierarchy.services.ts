import prisma from "../../../config/prisma.js";
import { Prisma, type MasterStatus, type HierarchyLevel } from "@prisma/client";
import {httpError} from "../../../utils/httpError.js";
//import {getUserOrganizationGroupId} from "../../../utils/admin/auth/organization.js";
export  type ProductHierarchyInput = {
    code:string;
    name: string;
    level: HierarchyLevel;
    parentId?: number | null;
}
  type ProductHierarchyOutput = {
  id: number;
  code: string;
  name: string;
  level: HierarchyLevel;
  parentId: number | null;
  status: MasterStatus;
  children: ProductHierarchyOutput[];
};
type ProductHierarchyRow =Omit<ProductHierarchyOutput ,"children">

export type ProductHierarchyUpdateInput = Omit<ProductHierarchyInput, "level" | "parentId"> 

const EXPECTED_PARENT_LEVELS: Record<HierarchyLevel, HierarchyLevel | null> = {
  GROUP:null,
  DEPARTMENT:"GROUP",
  SECTION:"DEPARTMENT"
}

async function validateParent(
  organizationGroupId: number,
  level: HierarchyLevel,
  parentId?: number | null 
){
  const expected = EXPECTED_PARENT_LEVELS[level];
  if(expected === null ){
    if(  parentId != null){
    throw httpError(400,` level ${level}cannot have Parent`);
  }
  return 
}
if(parentId == null ){
  throw httpError(400,`A ${level} must have a parent ${expected}`);
}

 const parent = await prisma.productHierarchy.findFirst({
    where: { id: parentId, organizationGroupId },
    select: { level: true },
  });

  if (!parent) {
    throw httpError(404, "Parent not found");
  }

  // 4. Parent must be exactly one level above
  if (parent.level !== expected) {
    throw httpError(400, `Parent of a ${level} must be a ${expected}`);
  }
}
function buildTree(rows:ProductHierarchyRow[]):ProductHierarchyOutput[]{
  const map = new Map<number, ProductHierarchyOutput>();


  for(const row of rows){
    map.set(row.id,{...row, children:[]});
  }
 const roots: ProductHierarchyOutput[] = [];
  for (const row of rows){
    const node = map.get(row.id)!;
if(row.parentId === null){
  roots.push(node);
}
else{
  const parent = map.get(row.parentId);
  if(parent){
    parent.children.push(node);

  }
}
  } 
  return roots;
}

export const productHierarchyService ={
  async getTree(organizationGroupId: number): Promise<ProductHierarchyOutput[]> {
    const rows = await prisma.productHierarchy.findMany({
      where:{organizationGroupId },
      orderBy:{name:"asc"},
      select:{id:true,code:true,name:true,level:true,parentId:true,status:true}
    })
    return buildTree(rows);
  },
  
    async create(data:ProductHierarchyInput,organizationGroupId:number,createdBy:number){
     await validateParent(organizationGroupId,data.level,data.parentId);
     const  existing = await prisma.productHierarchy.findFirst({
      where:{organizationGroupId,code:data.code, level:data.level},
      select:{id:true}
     })
     if(existing){
      throw httpError(409,`Code ${data.code} already exists at ${data.level} level`)
     }
      const created = await prisma.productHierarchy.create({
      data: {
        code: data.code,
        name: data.name,
        level: data.level,
        parentId: data.parentId ?? null,
        organizationGroupId,
        createdById: createdBy,
      },
      select: { id: true, code: true, name: true, level: true, parentId: true, status: true },
    });
     return { ...created, children: [] };
    },
async update(id:number,data:ProductHierarchyUpdateInput,organizationGroupId:number,updatedBy:number): Promise<ProductHierarchyOutput>{
  const existing = await prisma.productHierarchy.findFirst({
    where:{id,organizationGroupId},
    select:{code:true,level:true,name:true,}
  })
  if(!existing){
    throw httpError(404,`Product hierarchy with  ${id} not found`)
  }
  const duplicate = await prisma.productHierarchy.findFirst({
    where:{organizationGroupId,code:data.code,level:existing.level,NOT:{id}},
    select:{code:true,name:true}
  })
  if(duplicate){
    throw httpError(409,`Code ${data.code} already exists at ${existing.level} level`)
  }

  if(data.code === existing.code  && data.name === existing.name){
    throw httpError(400,`No changes detected for product hierarchy with code ${data.code} at ${existing.level} level`)
  }
  const updated = await prisma.productHierarchy.update({
    where:{id},
    data:{...data,updatedById:updatedBy},
    select: { id: true, code: true, name: true, level: true, parentId: true, status: true }
} )
  return { ...updated, children: [] };
},
async moveParent (id:number, newParentId:number, organizationGroupId:number, updatedBy:number): Promise<ProductHierarchyOutput>{
 const existing = await prisma.productHierarchy.findFirst({
    where:{id,organizationGroupId},
    select:{code:true,level:true,name:true,parentId:true}
  })  
  if(!existing){
    throw httpError(404,`Product hierarchy with  ${id} not found`)
  }
   if(existing.parentId=== null){
  throw httpError(400,`A ${existing.level} cannot be moved`);
 }
  await validateParent(organizationGroupId,existing.level,newParentId);

  if(existing.parentId === newParentId){
    throw httpError(400,`Product hierarchy with code ${existing.code} at ${existing.level} level is already under the specified parent`);
  }
 const move = await prisma.productHierarchy.update({
    where:{id},
    data:{parentId:newParentId,updatedById:updatedBy},  
    select: { id: true, code: true, name: true, level: true, parentId: true, status: true }
  })
  return { ...move, children: [] };
 
  
}
}


