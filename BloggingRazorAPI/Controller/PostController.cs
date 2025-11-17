using BloggingRazorAPI.Data;
using BloggingRazorAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BloggingRazorAPI.Controller
{
    [Route("posts")]
    [ApiController]
    public class PostController : ControllerBase
    {
        private readonly BlogContext _context;
        public PostController(BlogContext context)
        {
            _context = context;
        }

        // GET /posts
        [HttpGet]
        public async Task<ActionResult<IEnumerable<BlogPostDTO>>> GetPosts([FromQuery] string? term)
        {
            var query = _context.BlogPosts.AsQueryable();
            if (!string.IsNullOrEmpty(term))
            {
                query = query.Where(p => p.Title.Contains(term) || p.Content.Contains(term) || p.Category.Contains(term));
            }

            var posts = await query.ToListAsync();

            var postDtos = posts.Select(p => new BlogPostDTO
            {
                Id = p.Id,
                Title = p.Title,
                Content = p.Content,
                Category = p.Category,
                Tags = string.IsNullOrEmpty(p.Tags) ? new List<string>() : p.Tags.Split(',').ToList(),
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt
            }).ToList();
            return Ok(postDtos);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<BlogPostDTO>> GetPost(int id)
        {
            var post = await _context.BlogPosts.FindAsync(id);
            if (post == null)
            {
                return NotFound();
            }
            var postDto = new BlogPostDTO
            {
                Id = post.Id,
                Title = post.Title,
                Content = post.Content,
                Category = post.Category,
                Tags = string.IsNullOrEmpty(post.Tags) ? new List<string>() : post.Tags.Split(',').ToList(),
                CreatedAt = post.CreatedAt,
                UpdatedAt = post.UpdatedAt
            };
            return Ok(postDto);
        }

        // POST /posts
        [HttpPost]
        public async Task<ActionResult<BlogPostDTO>> CreatePost([FromBody] BlogPostDTO request)
        {
            if(!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var post = new BlogPost
            {
                Title = request.Title,
                Content = request.Content,
                Category = request.Category,
                Tags = request.Tags != null ? string.Join(",",request.Tags) : "",
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now

            };

            _context.BlogPosts.Add(post);
            await _context.SaveChangesAsync();

            // Cập nhật lại ID và trả về
            request.Id = post.Id;
            request.CreatedAt = post.CreatedAt;
            request.UpdatedAt = post.UpdatedAt;

            return CreatedAtAction(nameof(GetPost), new { id = post.Id }, request); // 201 Created
        }
        // 4. PUT: /posts/1 (Cập nhật bài viết)
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePost(int id, [FromBody] BlogPostDTO request)
        {
            var post = await _context.BlogPosts.FindAsync(id);
            if (post == null)
            {
                return NotFound(); // 404 Not Found
            }

            post.Title = request.Title;
            post.Content = request.Content;
            post.Category = request.Category;
            post.Tags = request.Tags != null ? string.Join(",", request.Tags) : "";
            post.UpdatedAt = DateTime.Now; // Cập nhật thời gian

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                return StatusCode(500);
            }

            // Mapping lại để trả về
            request.Id = post.Id;
            request.CreatedAt = post.CreatedAt;
            request.UpdatedAt = post.UpdatedAt;

            return Ok(request); // 200 OK
        }

        // 5. DELETE: /posts/1 (Xóa bài viết)
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePost(int id)
        {
            var post = await _context.BlogPosts.FindAsync(id);
            if (post == null)
            {
                return NotFound(); // 404 Not Found
            }

            _context.BlogPosts.Remove(post);
            await _context.SaveChangesAsync();

            return NoContent(); // 204 No Content
        }
    }
}
