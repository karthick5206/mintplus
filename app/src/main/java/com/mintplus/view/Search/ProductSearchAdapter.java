package com.mintplus.view.Search;

import android.graphics.Color;
import android.graphics.PorterDuff;
import android.text.Html;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Filter;
import android.widget.Filterable;
import android.widget.ImageView;
import android.widget.RelativeLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Products.adapter.ProductAdapter;

import java.util.ArrayList;
import java.util.List;

import de.hdodenhof.circleimageview.CircleImageView;

public class ProductSearchAdapter extends RecyclerView.Adapter<ProductSearchAdapter.MyViewHolder> implements Filterable {

    private List<ProductsList> mTopSellingList = new ArrayList<>();
    private List<ProductsList> mFilteredList = new ArrayList<>();

    public ProductSearchAdapter(List<ProductsList> aTopSellingList) {
        this.mTopSellingList = aTopSellingList;
    }

    @NonNull
    @Override
    public ProductSearchAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.autocomplete_layout, parent, false);
        return new ProductSearchAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull ProductSearchAdapter.MyViewHolder holder, int position) {
      Glide.with(holder.mProductLogo.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL+mTopSellingList.get(position).productlogo).into(holder.mProductLogo);

      holder.mProductName.setText(mTopSellingList.get(position).productname);
      holder.mUnits.setText(mTopSellingList.get(position).Units);
    }

    @Override
    public int getItemCount() {
        return mTopSellingList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        ImageView mProductLogo;
        TextView mProductName,mUnits;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
           mProductLogo=itemView.findViewById(R.id.icon);
            mProductName=itemView.findViewById(R.id.productname);
            mUnits=itemView.findViewById(R.id.units);
        }

        @Override
        public void onClick(View v) {

        }
    }

    @Override
    public Filter getFilter() {
        return new Filter() {
            @Override
            protected FilterResults performFiltering(CharSequence charSequence) {
                String charString = charSequence.toString();
                if (charString.isEmpty()) {
                    mFilteredList = mTopSellingList;
                } else {
                    List<ProductsList> filteredList = new ArrayList<>();
                    for (ProductsList row : mTopSellingList) {

                        // name match condition. this might differ depending on your requirement
                        // here we are looking for name or phone number match
                        if (row.productname.toLowerCase().contains(charString.toLowerCase()) || row.Units.contains(charSequence)) {
                            filteredList.add(row);
                        }
                    }

                    mFilteredList = filteredList;
                }

                FilterResults filterResults = new FilterResults();
                filterResults.values = mFilteredList;
                return filterResults;
            }

            @Override
            protected void publishResults(CharSequence charSequence, FilterResults filterResults) {
                mFilteredList = (ArrayList<ProductsList>) filterResults.values;
                notifyDataSetChanged();
            }
        };
    }
}
