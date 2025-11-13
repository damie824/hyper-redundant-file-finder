use std::collections::{HashMap, VecDeque};
use std::fs::File;
use std::io::{BufReader, Read};
use std::sync::{Arc, Mutex};
use std::thread;
use sha2::{Digest, Sha256};
use walkdir::WalkDir;

//작업 큐
struct JobQueue {
    files: VecDeque<String>,
}

// 결과 맵
type ResultMap = HashMap<String, Vec<String>>;

// 파일 해시 계산 헬퍼
fn get_file_hash(path: &std::path::Path) -> Result<String, std::io::Error> {
    let file = File::open(path)?;
    let mut reader = BufReader::new(file);
    let mut hasher = Sha256::new();
    let mut buffer = [0; 1024];

    loop {
        let n = reader.read(&mut buffer)?;
        if n == 0 {
            break;
        }
        hasher.update(&buffer[..n]);
    }

    Ok(hex::encode(hasher.finalize()))
}

#[tauri::command]
pub async fn find_duplicates(path: String) -> Result<ResultMap, String> {
    //파일 목록 가져오기
    let all_files: VecDeque<_> = WalkDir::new(&path)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .map(|e| e.path().to_path_buf().display().to_string())
        .collect();

    let job_queue = Arc::new(Mutex::new(JobQueue { files: all_files }));
    let result_map: Arc<Mutex<ResultMap>> = Arc::new(Mutex::new(HashMap::new()));

    let mut thread_handles = vec![];
    let cpu_count = num_cpus::get();

    for _ in 0..cpu_count {
        let job_queue_clone = job_queue.clone();
        let result_map_clone = result_map.clone();

        //워커 스레드 생성
        let handle = thread::spawn(move || {
            loop {
                let job_path;
                {
                    let mut queue = job_queue_clone.lock().unwrap();
                    //파일이 비어있다면 검사하지 않음
                    if queue.files.is_empty() {
                        break;
                    }
                    job_path = queue.files.pop_front().unwrap();
                }
                if let Ok(hash) = get_file_hash((&job_path).as_ref()) {
                    {
                        let mut map = result_map_clone.lock().unwrap();
                        map.entry(hash).or_default().push(job_path);
                    }
                }
            }
        });
        thread_handles.push(handle);
    }

    //검사 결과 핸들
    for handle in thread_handles {
        handle.join().unwrap();
    }

    let mut final_results = Arc::try_unwrap(result_map)
        .unwrap()
        .into_inner()
        .unwrap();

    final_results.retain(|_hash, paths| paths.len() > 1);

    Ok(final_results)
}
