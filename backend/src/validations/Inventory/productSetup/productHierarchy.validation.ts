import type {ProductHierarchyInput,ProductHierarchyUpdateInput} from '../../../services/inventory/productSetup/productHierarchy.services.js'
import { HierarchyLevel } from "@prisma/client";

export type HierarchyField =
  | "code" | "name" | "level" | "parentId" |"newParentId" ;
 
export type MoveInput = { newParentId: number };
  export const parseId=(value:unknown):number|null=>{
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id:null;
  }

 export  type ParseResult<T>=
 | { ok: true; data: T }
  | { ok: false; field: HierarchyField, error: string; };

const CODE_MAX = 10;
const NAME_MAX = 100;


const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
export const isHierarchyLevel=(value:unknown):value is HierarchyLevel=>{
    return Object.values(HierarchyLevel).includes(value as HierarchyLevel);
  };
  export const parseCreateInput=(body:unknown):ParseResult<ProductHierarchyInput>=>{
    
    if (!isObject(body)) {
    return { ok: false, field: "code", error: "Request body must be an object" };
   }

  
     if (typeof body.code !== "string") return { ok: false, field: "code", error: "Code is required" };
      const code = String(body?.code ??"").trim().toUpperCase();
     if(code.length ===0 ){
        return {ok:false,field:'code',error:'Code is required'};    
    }
    if(code.length >= CODE_MAX){
        return {ok:false,field:'code',error:`Code must be less than ${CODE_MAX} characters`};    
    }

     if (typeof body.name !== "string") return { ok: false, field: "name", error: "Name is required" };
    const name =String(body?.name ??"").trim();
    if(name.length ===0){
        return {ok:false,field:'name',error:'Name is required'};    
    }
    if(name.length >= NAME_MAX){
        return {ok:false,field:'name',error:`Name must be less than ${NAME_MAX} characters`};    
    }
 const level = typeof body.level === "string" ? body.level.trim().toUpperCase() : body.level;
    if(!(isHierarchyLevel(level))){
        return {ok:false,field:'level',error:"Level must be GROUP, DEPARTMENT or SECTION"};    
    }
    let parentId: number | null = null;

    if(body?.parentId != null){
        parentId=parseId(body.parentId);
        if(parentId === null){
            return {ok:false,field:'parentId',error:'ParentId must be a positive integer'};    
        }
    }
   
    return {ok:true, data:{code,name,level,parentId}};      
  }

  export const parseUpdateInput=(body:unknown):ParseResult<ProductHierarchyUpdateInput>=>{
    if (!isObject(body)) {
        return { ok: false, field: "code", error: "Request body must be an object" };
       }

       
     if (typeof body.code !== "string") return { ok: false, field: "code", error: "Code is required" };
      const code = String(body?.code ??"").trim().toUpperCase();
     if(code.length ===0 ){
        return {ok:false,field:'code',error:'Code is required'};    
    }
    if(code.length >= CODE_MAX){
        return {ok:false,field:'code',error:`Code must be less than ${CODE_MAX} characters`};    
    }

     if (typeof body.name !== "string") return { ok: false, field: "name", error: "Name is required" };
    const name =String(body?.name ??"").trim();
    if(name.length ===0){
        return {ok:false,field:'name',error:'Name is required'};    
    }
    if(name.length >= NAME_MAX){
        return {ok:false,field:'name',error:`Name must be less than ${NAME_MAX} characters`};    
    }

     return { ok: true, data: { code,name } };
    }

    export const parseMoveInput=(body:unknown):ParseResult<MoveInput>=>{
          if (!isObject(body)) {
    return { ok: false, field: "newParentId", error: "Request body must be an object" };
  }

  const newParentId = parseId(body?.newParentId);
  if (newParentId === null) {
    return { ok: false, field: "newParentId", error: "New parent id must be a positive number" };
  }

  return { ok: true, data: { newParentId } };

    }
