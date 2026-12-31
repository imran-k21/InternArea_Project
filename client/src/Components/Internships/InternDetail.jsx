import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom';
import { selectUser } from '../../Feature/Userslice';
import {useSelector} from 'react-redux';
import api from '../../api';
import { uploadResumePdf } from '../../utils/resumeUpload';
import "./detail.css"
function InternDetail() {
  const user=useSelector(selectUser)
  const [isDivVisible,setDivVisible]=useState(false)
  const [textArea,setTextArea]=useState("");
  const [availability, setAvailability] = useState("immediate");
  const [noticePeriod, setNoticePeriod] = useState("");
  const [customResumeUrl, setCustomResumeUrl] = useState("");
  const [customResumeFile, setCustomResumeFile] = useState(null);
  const [profileResumeUrl, setProfileResumeUrl] = useState("");
  const [profileResumeName, setProfileResumeName] = useState("");
  const navigate=useNavigate()
  let search=window.location.search;
  const params=new URLSearchParams(search);
const id=params.get("q")


  const [data,setData]=useState({})
  const [loadError,setLoadError]=useState("")
  const [isSubmitting,setIsSubmitting]=useState(false)
  useEffect(() => {
    if (user?.uid && isDivVisible) {
      api.get("/api/profile/me").then(({ data: profile }) => {
        setProfileResumeUrl(profile.resumeUrl || "");
        setProfileResumeName(profile.resumeName || "");
        setCustomResumeUrl(profile.resumeUrl || "");
      }).catch(() => {});
    }
  }, [user?.uid, isDivVisible]);

  useEffect(() => {
    if (!id) {
      setLoadError("The listing ID is missing.");
      return undefined;
    }
    let active = true;
    const fetchData = async () => {
      try {
        const response = await api.get(`/api/internship/${id}`);
        if (active) setData(response.data);
      } catch (error) {
        if (active) setLoadError(error.response?.data?.error || "Unable to load this listing.");
      }
    };
    fetchData();
    return () => { active = false; };
  }, [id]);
  const show=()=>{
    setDivVisible(true)
  }
  const hide= ()=>{
    setDivVisible(false)
  }

  const submitApplication = async () => {
    if (!user) {
      navigate("/register");
      return;
    }
    if (!textArea.trim()) {
      alert("Please enter a cover letter before submitting.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (!availability) {
        alert("Please select your availability.");
        return;
      }
      let submittedResumeUrl = customResumeUrl;
      let submittedResumeName = profileResumeName;
      if (!customResumeFile && !submittedResumeUrl) {
        alert("Please upload a PDF resume before submitting your application.");
        return;
      }
      if (customResumeFile) {
        const uploaded = await uploadResumePdf(customResumeFile, user.uid);
        submittedResumeUrl = uploaded.url;
        submittedResumeName = uploaded.name;
      }
      await api.post("/api/application", {
        coverLetter: textArea,
        listingId: id,
        listingType: "internship",
        availability,
        noticePeriod,
        customResumeUrl: submittedResumeUrl.trim(),
        customResumeName: submittedResumeName,
      });
      alert("Application submitted successfully.");
      setDivVisible(false);
      setTextArea("");
      setAvailability("immediate");
      setNoticePeriod("");
      navigate("/internships");
    } catch (error) {
      alert(error.response?.data?.error || "Unable to submit your application. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadError) return <div className="details-app"><p role="alert">{loadError}</p></div>;
  if (!data._id) return <div className="details-app"><p>Loading listing details...</p></div>;

  return (
    <div>
      <div className='details-app'>
      
        <h1 className='font-bold text-3xl'>{data.title}</h1>
        <div className='mt-14 shadow-sm rounded-md border'>
        <p className='mb-4 mt-3' id='boxer'> <i className='bi bi-arrow-up-right text-blue-500' ></i> Actively Hiring</p>
        <div className='main-info align-baseline mr-96 mt-7'>
        <p className='text-xl font-bold mt-4 '>{data.title}</p>
        <p className='text-sm text-slate-300 font-bold'>{data.company}</p>
        <p><i class="bi bi-geo-alt-fill"></i> {data.location}</p>
        </div>
        <div className="flex text-sm justify-between">
                    <p className="mt-3 text-slate-400">
                      {" "}
                      <i class="bi bi-play-circle-fill"></i> Start Date <br />{" "}
                      {data.StartDate}
                    </p>

                    <p className="mt-3 text-slate-400">
                      {" "}
                      <i class="bi bi-calendar-check-fill"></i> Duration{" "}
                      <br />
                      {data.Duration}
                    </p>

                    <p className="mt-3 text-slate-400">
                      {" "}
                      <i class="bi bi-cash"></i> Stipend <br /> {data.stipend}
                    </p>
          </div>
          <div className='flex'>
          <p className='bg-green-100 rounded-md ml-4 text-green-300'> <i class="bi bi-clock"></i> 12/12/2012</p>
          </div>
          <hr />
          <div className='aboutCompany flex justify-start'>
            <p className='mt-3 text-xl font-bold text-start'>About {data.company}</p>
            <br/>
          </div>
          <div className='flex'>
          <p className='text-blue-500'>Instagram page <i className='bi bi-arrow-up-right-square'></i></p>
          
          </div>
          <p className='mt-4 '>{data.aboutCompany}</p>
          <div className='about-Job'>
        <p className='mt-3 text-xl font-bold text-start'>About Internship</p>
        <p>{data.aboutInternship}</p>
        </div>
        <p className='text-blue-500 justify-start'>Learn Business Communication</p>
        <div className='whocan'>
          <p className='mt-3 text-xl font-bold text-start'>Who can apply</p>
          <p>{data.Whocanapply}</p>
        </div>
        <p className='mt-3 text-xl font-bold text-start'>Perks</p>
          <p>{Array.isArray(data.perks) ? data.perks.join(", ") : data.perks}</p>
          
          <p className='mt-3 text-xl font-bold text-start'> Additional information</p>
          <p>{data.AdditionalInfo}</p>

          <p className='mt-3 text-xl font-bold text-start'> Number of opening</p>
          <p className='text-start'>{data.numberOfopning}</p>
          <div className='flex justify-center mt-6 bg-blue-500 w-40 text-center text-white font-bold '>
          <button className='flex justify-center align-middle' onClick={show} >Apply</button>

          </div>
        </div>
        
        
      
    </div>
      {isDivVisible &&(
  <>
  <div className="application-page">
    <div className="bg">
      <button className='close2' onClick={hide} ><i className='bi-bi-x'></i> close</button>
      <p>Applying for {data.company}</p>
      <p className='mt-3 text-sm font-bold text-start mb-3'>{data.aboutCompany}</p>

    </div>
    <div className="moreSteps">
      <p className='font-semibold text-xl'>Your resume</p>
      <small>your current resume will be submitted along with the application</small>

      <p className='mt-5 font-semibold text-xl'>Your availability</p>
      <p className='text-sm text-slate-500 mb-2'>Select the option that best describes when you can join.</p>
      <div className="grid gap-2">
        <label><input type="radio" name="availability" value="immediate" checked={availability === "immediate"} onChange={(e) => setAvailability(e.target.value)} /> Available to join immediately</label>
        <label><input type="radio" name="availability" value="serving_notice" checked={availability === "serving_notice"} onChange={(e) => setAvailability(e.target.value)} /> Currently serving notice period</label>
        <label><input type="radio" name="availability" value="notice_required" checked={availability === "notice_required"} onChange={(e) => setAvailability(e.target.value)} /> Need to serve notice period</label>
        <label><input type="radio" name="availability" value="other" checked={availability === "other"} onChange={(e) => setAvailability(e.target.value)} /> Other</label>
      </div>
      {(availability === "serving_notice" || availability === "notice_required" || availability === "other") && (
        <label className="block mt-3 text-sm font-semibold">Notice period / availability details
          <input className="block w-full border rounded-lg p-2 mt-1" value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)} placeholder="e.g. 30 days / Can join after 15 January" />
        </label>
      )}
      <p className='mt-5 font-semibold text-xl'>Resume (PDF)</p>
      {profileResumeUrl && !customResumeFile ? <p className="text-sm text-green-700">Profile resume available: <a className="underline" href={profileResumeUrl} target="_blank" rel="noreferrer">{profileResumeName || "View current resume"}</a></p> : <p className="text-sm text-amber-700">Choose a PDF resume to attach to this application.</p>}
      <label className="block text-sm font-semibold mt-2">Upload or replace resume
        <input type="file" accept="application/pdf,.pdf" className="block w-full border rounded-lg p-2 mt-1" onChange={(e) => setCustomResumeFile(e.target.files?.[0] || null)} />
      </label>
      {customResumeFile && <small className="text-blue-700">Selected: {customResumeFile.name}</small>}
      <small className="block text-slate-500 mt-1">PDF only, maximum 5 MB. Leave this empty to use your saved profile resume.</small>
      <p className='mt-5 font-semibold text-xl'>Cover letter</p>
      <p>Why should we hire you for this role?</p>
      <textarea name="coverLetter" id="text" value={textArea} onChange={(e)=>setTextArea(e.target.value)}></textarea>

      <div className="submit flex justify-center">
        {user?(
    <button className='submit-btn' onClick={submitApplication} disabled={isSubmitting}>{isSubmitting ? "Submitting..." : "Submit application"}</button>
        ):(
          <Link to={"/register"}>
          <button className='submit-btn'  >Submit application</button>
          </Link>
        )
          
        }
  </div>
  </div>
  </>
)

}
    </div>
  )
}

export default InternDetail