from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from dotenv import load_dotenv
from processor import DocumentProcessor
from agents import MultiAgentSystem
from langchain_core.messages import HumanMessage, AIMessage

load_dotenv()

app = FastAPI(title="Smart GPT AI Research Assistant")
processor = DocumentProcessor()
agents = MultiAgentSystem()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AskRequest(BaseModel):
    prompt: str

class ApprovalRequest(BaseModel):
    approved: bool

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "Smart GPT Backend"}

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDFs are supported in this phase.")
    
    content = await file.read()
    num_chunks = await processor.process_pdf(content, file.filename)
    return {"message": "Document processed", "chunks": num_chunks}

@app.post("/ask")
async def ask_question(request: AskRequest):
    retriever = processor.get_retriever()
    docs = retriever.invoke(request.prompt)
    context = "\n\n".join([doc.page_content for doc in docs])
    
    # Simple RAG for now, will be upgraded to Agent workflow
    return {"response": "Processed with context", "context_length": len(context)}

@app.post("/summary")
async def get_summary():
    try:
        retriever = processor.get_retriever()
        docs = retriever.invoke("Summarize this document")
        context = "\n\n".join([doc.page_content for doc in docs]) if docs else "No content."
        
        initial_state = {
            "messages": [HumanMessage(content="Summarize this")],
            "context": context,
            "agent_type": "summarizer",
            "approved": True
        }
        result = agents.graph.invoke(initial_state)
        return {"summary": result["messages"][-1].content}
    except Exception as e:
        return {"summary": f"Research error: {str(e)}"}

@app.post("/quiz")
async def generate_quiz(request: ApprovalRequest):
    if not request.approved:
        return {"message": "Awaiting approval for quiz generation."}
    
    try:
        retriever = processor.get_retriever()
        docs = retriever.invoke("Key concepts for quiz")
        context = "\n\n".join([doc.page_content for doc in docs]) if docs else "No content."
        
        initial_state = {
            "messages": [HumanMessage(content="Generate quiz")],
            "context": context,
            "agent_type": "quiz_gen",
            "approved": True
        }
        result = agents.graph.invoke(initial_state)
        return {"quiz": result["messages"][-1].content}
    except Exception as e:
        return {"quiz": f"Quiz error: {str(e)}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
